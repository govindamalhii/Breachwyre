"""Hardened War Room WebSocket + REST case chat routes with sequence backfill & validation."""

import json
from typing import Dict, List, Optional
from fastapi import APIRouter, Depends, Header, HTTPException, Request, WebSocket, WebSocketDisconnect, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.core.config import MAX_WS_FRAME_BYTES, MAX_WS_TEXT_CHARS, SessionLocal
from app.core.security import (
    can_access_case,
    extract_bearer_token,
    extract_ws_token,
    get_current_user,
    get_user_by_token_for_ws,
    normalize_role,
)
from app.models.database import CaseMessage, ServiceRequest, User, get_db
from app.schemas.schemas import ChatMessageCreateRequest
from app.services.audit import record_audit_event

router = APIRouter(prefix="/api", tags=["Case Chat"])

SAFE_IMAGE_PREFIXES = (
    "data:image/png;",
    "data:image/jpeg;",
    "data:image/jpg;",
    "data:image/webp;",
    "data:image/gif;",
)
ALLOWED_WS_TYPES = {"ping", "sync", "read", "chat"}


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, request_id: int, subprotocol: Optional[str] = None):
        await websocket.accept(subprotocol=subprotocol)
        self.active_connections.setdefault(request_id, []).append(websocket)

    def disconnect(self, websocket: WebSocket, request_id: int):
        conns = self.active_connections.get(request_id, [])
        if websocket in conns:
            conns.remove(websocket)

    async def broadcast(self, message: dict, request_id: int):
        for connection in list(self.active_connections.get(request_id, [])):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection, request_id)


manager = ConnectionManager()


def _serialize_message(msg: CaseMessage, sender: Optional[User]) -> dict:
    return {
        "type": "chat",
        "id": msg.id,
        "seq": msg.seq,
        "message_type": msg.message_type,
        "content": msg.content,
        "createdAt": msg.created_at.isoformat() + "Z",
        "is_read": msg.is_read,
        "sender": (
            {"id": sender.id, "name": sender.name, "role": normalize_role(sender.role)}
            if sender
            else None
        ),
    }


def _validate_message_content(raw_content: object) -> tuple[str, str]:
    if not isinstance(raw_content, str):
        raise HTTPException(status_code=400, detail="Message content must be a string.")
    content = raw_content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="Message content cannot be empty.")

    lower = content.lower()
    if lower.startswith("data:"):
        if len(content.encode("utf-8")) > MAX_WS_FRAME_BYTES:
            raise HTTPException(status_code=413, detail="Image attachment exceeds frame size limit.")
        if not any(lower.startswith(prefix) for prefix in SAFE_IMAGE_PREFIXES):
            raise HTTPException(status_code=400, detail="Unsupported attachment format. Use PNG, JPG, WEBP, or GIF.")
        return content, "image"

    if len(content) > MAX_WS_TEXT_CHARS:
        raise HTTPException(status_code=413, detail=f"Text message exceeds {MAX_WS_TEXT_CHARS} character limit.")
    return content, "text"


def _next_case_seq(db: Session, request_id: int) -> int:
    current_max = db.query(func.max(CaseMessage.seq)).filter(CaseMessage.request_id == request_id).scalar() or 0
    return int(current_max) + 1


def _fetch_messages_after_seq(db: Session, request_id: int, after_seq: int = 0) -> List[CaseMessage]:
    return (
        db.query(CaseMessage)
        .options(joinedload(CaseMessage.sender))
        .filter(CaseMessage.request_id == request_id, CaseMessage.seq > after_seq)
        .order_by(CaseMessage.seq.asc(), CaseMessage.id.asc())
        .all()
    )


@router.websocket("/cases/{request_id}/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    request_id: int,
    token: Optional[str] = None,
    last_seq: int = 0,
):
    db = SessionLocal()
    try:
        raw_token = extract_ws_token(websocket, token)
        user = get_user_by_token_for_ws(raw_token, db)
        client_host = websocket.client.host if websocket.client else "unknown"

        if not user:
            record_audit_event(
                db,
                action="ws.auth_rejected",
                resource_type="case",
                resource_id=request_id,
                ip_address=client_host,
                details={"reason": "invalid_or_missing_token"},
                commit=True,
            )
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        case = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
        if not can_access_case(user, case, write=False):
            record_audit_event(
                db,
                action="ws.idor_blocked",
                resource_type="case",
                resource_id=request_id,
                actor=user,
                ip_address=client_host,
                commit=True,
            )
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        # Echo bearer subprotocol if client used Sec-WebSocket-Protocol authentication
        proto_header = websocket.headers.get("sec-websocket-protocol", "")
        chosen_proto = None
        for part in proto_header.split(","):
            item = part.strip()
            if item.startswith("bearer."):
                chosen_proto = item
                break

        await manager.connect(websocket, request_id, subprotocol=chosen_proto)

        # Automatic reconnect backfill if last_seq >= 0 was supplied
        if last_seq > 0:
            missed = _fetch_messages_after_seq(db, request_id, after_seq=last_seq)
            for msg in missed:
                await websocket.send_json(_serialize_message(msg, msg.sender))
            latest = missed[-1].seq if missed else last_seq
            await websocket.send_json({"type": "sync_complete", "latest_seq": latest})

        while True:
            raw_data = await websocket.receive_text()
            if len(raw_data.encode("utf-8", errors="ignore")) > MAX_WS_FRAME_BYTES:
                await websocket.send_json(
                    {"type": "error", "code": "PAYLOAD_TOO_LARGE", "detail": "WebSocket frame exceeds maximum size."}
                )
                await websocket.close(code=status.WS_1009_MESSAGE_TOO_BIG)
                break

            try:
                data = json.loads(raw_data)
            except Exception:
                await websocket.send_json(
                    {"type": "error", "code": "INVALID_JSON", "detail": "WebSocket payload must be valid JSON."}
                )
                continue

            if not isinstance(data, dict):
                await websocket.send_json(
                    {"type": "error", "code": "INVALID_PAYLOAD", "detail": "WebSocket payload must be a JSON object."}
                )
                continue

            msg_kind = data.get("type", "chat")
            if msg_kind not in ALLOWED_WS_TYPES:
                await websocket.send_json(
                    {"type": "error", "code": "UNSUPPORTED_TYPE", "detail": f"Unsupported message type '{msg_kind}'."}
                )
                continue

            if msg_kind == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            if msg_kind == "sync":
                since_seq = data.get("last_seq", 0)
                if not isinstance(since_seq, int) or since_seq < 0:
                    await websocket.send_json(
                        {"type": "error", "code": "INVALID_SEQ", "detail": "last_seq must be a non-negative integer."}
                    )
                    continue
                missed = _fetch_messages_after_seq(db, request_id, after_seq=since_seq)
                for msg in missed:
                    await websocket.send_json(_serialize_message(msg, msg.sender))
                latest = missed[-1].seq if missed else since_seq
                await websocket.send_json({"type": "sync_complete", "latest_seq": latest})
                continue

            if not can_access_case(user, case, write=True):
                await websocket.send_json(
                    {"type": "error", "code": "FORBIDDEN", "detail": "Read-only roles cannot send or mutate chat state."}
                )
                continue

            if msg_kind == "read":
                msg_id = data.get("message_id")
                if not isinstance(msg_id, int):
                    await websocket.send_json(
                        {"type": "error", "code": "INVALID_MESSAGE_ID", "detail": "message_id must be an integer."}
                    )
                    continue
                msg = (
                    db.query(CaseMessage)
                    .filter(CaseMessage.id == msg_id, CaseMessage.request_id == request_id)
                    .first()
                )
                if msg and msg.sender_id != user.id and not msg.is_read:
                    msg.is_read = True
                    db.commit()
                    await manager.broadcast({"type": "read_receipt", "message_id": msg_id}, request_id)
                continue

            try:
                clean_content, message_type = _validate_message_content(data.get("content"))
            except HTTPException as exc:
                await websocket.send_json(
                    {"type": "error", "code": "VALIDATION_ERROR", "detail": str(exc.detail)}
                )
                continue

            next_seq = _next_case_seq(db, request_id)
            new_msg = CaseMessage(
                request_id=request_id,
                sender_id=user.id,
                seq=next_seq,
                message_type=message_type,
                content=clean_content,
            )
            db.add(new_msg)
            db.commit()
            db.refresh(new_msg)

            await manager.broadcast(_serialize_message(new_msg, user), request_id)
    except WebSocketDisconnect:
        manager.disconnect(websocket, request_id)
    finally:
        manager.disconnect(websocket, request_id)
        db.close()


@router.get("/cases/{request_id}/messages")
def get_messages(
    request_id: int,
    after_seq: int = 0,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    user = get_current_user(extract_bearer_token(authorization), db)
    case = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if not can_access_case(user, case, write=False):
        raise HTTPException(status_code=403, detail="Not authorized to view this conversation.")

    msgs = _fetch_messages_after_seq(db, request_id, after_seq=max(0, after_seq))
    return [_serialize_message(m, m.sender) for m in msgs]


@router.post("/cases/{request_id}/messages")
async def post_message_rest(
    request_id: int,
    req: ChatMessageCreateRequest,
    request: Request,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    """REST fallback endpoint so chat works reliably even if a mobile proxy drops WebSockets."""
    user = get_current_user(extract_bearer_token(authorization), db)
    case = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    if not case:
        raise HTTPException(status_code=404, detail="Case not found")
    if not can_access_case(user, case, write=True):
        raise HTTPException(status_code=403, detail="Not authorized to send messages to this case.")

    clean_content, message_type = _validate_message_content(req.content)
    next_seq = _next_case_seq(db, request_id)
    new_msg = CaseMessage(
        request_id=request_id,
        sender_id=user.id,
        seq=next_seq,
        message_type=message_type,
        content=clean_content,
    )
    db.add(new_msg)
    db.flush()
    record_audit_event(
        db,
        action="chat.message_sent",
        resource_type="case",
        resource_id=request_id,
        actor=user,
        request=request,
        details={"seq": next_seq, "message_type": message_type},
    )
    db.commit()
    db.refresh(new_msg)

    payload = _serialize_message(new_msg, user)
    await manager.broadcast(payload, request_id)
    return payload
