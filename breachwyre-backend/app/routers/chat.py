"""Reliable WebSocket + REST hybrid case chat routes with heartbeat support."""

import json
from typing import Dict, List
from fastapi import APIRouter, Depends, Header, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session, joinedload

from app.core.config import SessionLocal
from app.core.security import extract_bearer_token, get_current_user, get_user_by_token_for_ws
from app.models.database import CaseMessage, ServiceRequest, User, get_db
from app.schemas.schemas import ChatMessageCreateRequest

router = APIRouter(prefix="/api", tags=["Case Chat"])

SAFE_IMAGE_PREFIXES = (
    "data:image/png;",
    "data:image/jpeg;",
    "data:image/jpg;",
    "data:image/webp;",
    "data:image/gif;",
)


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, request_id: int):
        await websocket.accept()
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


def _can_access_case(user: User, case: ServiceRequest) -> bool:
    if not case:
        return False
    if user.role == "Admin":
        return True
    if user.role == "Client" and case.client_id == user.id:
        return True
    if user.role == "Specialist" and case.specialist_id == user.id:
        return True
    return False


def _serialize_message(msg: CaseMessage, sender: User) -> dict:
    return {
        "type": "chat",
        "id": msg.id,
        "message_type": msg.message_type,
        "content": msg.content,
        "createdAt": msg.created_at.isoformat() + "Z",
        "is_read": msg.is_read,
        "sender": {"id": sender.id, "name": sender.name, "role": sender.role} if sender else None,
    }


def _validate_message_content(raw_content: str) -> tuple[str, str]:
    content = (raw_content or "").strip()
    if not content or len(content) > 2_000_000:
        raise HTTPException(status_code=400, detail="Message is empty or exceeds size limit.")
    lower = content.lower()
    if lower.startswith("data:"):
        if not any(lower.startswith(prefix) for prefix in SAFE_IMAGE_PREFIXES):
            raise HTTPException(status_code=400, detail="Unsupported attachment format. Use PNG, JPG, WEBP, or GIF.")
        return content, "image"
    return content, "text"


@router.websocket("/cases/{request_id}/ws")
async def websocket_endpoint(websocket: WebSocket, request_id: int, token: str = None):
    db = SessionLocal()
    user = get_user_by_token_for_ws(token, db)
    if not user:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return

    case = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    if not _can_access_case(user, case):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return

    await manager.connect(websocket, request_id)
    try:
        while True:
            raw_data = await websocket.receive_text()
            try:
                data = json.loads(raw_data)
            except Exception:
                data = {"type": "chat", "content": raw_data}

            msg_kind = data.get("type", "chat")

            if msg_kind == "ping":
                await websocket.send_json({"type": "pong"})
                continue

            if msg_kind == "read":
                msg_id = data.get("message_id")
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
                clean_content, message_type = _validate_message_content(data.get("content", ""))
            except HTTPException:
                continue

            new_msg = CaseMessage(
                request_id=request_id,
                sender_id=user.id,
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
        db.close()


@router.get("/cases/{request_id}/messages")
def get_messages(request_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    case = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    if not _can_access_case(user, case):
        raise HTTPException(status_code=403, detail="Not authorized to view this conversation.")

    msgs = (
        db.query(CaseMessage)
        .options(joinedload(CaseMessage.sender))
        .filter(CaseMessage.request_id == request_id)
        .order_by(CaseMessage.created_at.asc())
        .all()
    )
    return [_serialize_message(m, m.sender) for m in msgs]


@router.post("/cases/{request_id}/messages")
async def post_message_rest(
    request_id: int,
    req: ChatMessageCreateRequest,
    authorization: str = Header(None),
    db: Session = Depends(get_db),
):
    """REST fallback endpoint so chat works reliably even if a mobile proxy drops WebSockets."""
    user = get_current_user(extract_bearer_token(authorization), db)
    case = db.query(ServiceRequest).filter(ServiceRequest.id == request_id).first()
    if not _can_access_case(user, case):
        raise HTTPException(status_code=403, detail="Not authorized to send messages to this case.")

    clean_content, message_type = _validate_message_content(req.content)
    new_msg = CaseMessage(
        request_id=request_id,
        sender_id=user.id,
        message_type=message_type,
        content=clean_content,
    )
    db.add(new_msg)
    db.commit()
    db.refresh(new_msg)

    payload = _serialize_message(new_msg, user)
    await manager.broadcast(payload, request_id)
    return payload
