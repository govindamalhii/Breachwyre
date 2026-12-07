"""Real-time WebSocket war room and chat history routes."""

import json
from typing import Dict, List
from fastapi import APIRouter, Depends, Header, HTTPException, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session

from app.core.config import SessionLocal
from app.core.security import extract_bearer_token, get_current_user, get_user_by_token_for_ws
from app.models.database import Incident, Message, User, get_db

router = APIRouter(prefix="/api", tags=["Real-Time War Room"])


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, incident_id: int):
        await websocket.accept()
        self.active_connections.setdefault(incident_id, []).append(websocket)

    def disconnect(self, websocket: WebSocket, incident_id: int):
        if incident_id in self.active_connections and websocket in self.active_connections[incident_id]:
            self.active_connections[incident_id].remove(websocket)

    async def broadcast_to_incident(self, message: dict, incident_id: int):
        for connection in list(self.active_connections.get(incident_id, [])):
            try:
                await connection.send_json(message)
            except Exception:
                self.disconnect(connection, incident_id)


manager = ConnectionManager()


def _can_access_case(user: User, inc: Incident) -> bool:
    if not inc:
        return False
    if user.role == "Admin":
        return True
    if user.role == "Victim" and inc.reporter_id == user.id:
        return True
    if user.role == "Expert" and inc.assigned_expert_id == user.id:
        return True
    return False


@router.websocket("/incident/{incident_id}/ws")
async def websocket_endpoint(websocket: WebSocket, incident_id: int, token: str = None):
    db = SessionLocal()
    user = get_user_by_token_for_ws(token, db)
    if not user:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return

    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not _can_access_case(user, inc):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return

    await manager.connect(websocket, incident_id)
    try:
        while True:
            raw_data = await websocket.receive_text()
            try:
                data = json.loads(raw_data)
            except Exception:
                data = {"type": "chat", "content": raw_data}

            if data.get("type") == "read":
                msg_id = data.get("message_id")
                msg = db.query(Message).filter(Message.id == msg_id).first()
                if msg and msg.sender_id != user.id:
                    msg.is_read = True
                    db.commit()
                    await manager.broadcast_to_incident(
                        {"type": "read_receipt", "message_id": msg_id}, incident_id
                    )
            else:
                content = (data.get("content") or "").strip()
                if not content or len(content) > 2_000_000:
                    continue
                new_msg = Message(incident_id=incident_id, sender_id=user.id, content=content)
                db.add(new_msg)
                db.commit()
                db.refresh(new_msg)

                payload = {
                    "type": "chat",
                    "id": new_msg.id,
                    "content": new_msg.content,
                    "createdAt": new_msg.created_at.isoformat() + "Z",
                    "is_read": False,
                    "sender": {"name": user.name, "role": user.role},
                }
                await manager.broadcast_to_incident(payload, incident_id)
    except WebSocketDisconnect:
        manager.disconnect(websocket, incident_id)
    finally:
        db.close()


@router.get("/incident/{incident_id}/chat")
def get_chat(incident_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not _can_access_case(user, inc):
        raise HTTPException(status_code=403, detail="Not authorized to view this case conversation")

    msgs = db.query(Message).filter(Message.incident_id == incident_id).order_by(Message.created_at.asc()).all()
    res = []
    for m in msgs:
        sender = db.query(User).filter(User.id == m.sender_id).first()
        res.append(
            {
                "id": m.id,
                "content": m.content,
                "createdAt": m.created_at.isoformat() + "Z",
                "is_read": m.is_read,
                "sender": {"name": sender.name, "role": sender.role} if sender else None,
            }
        )
    return res
