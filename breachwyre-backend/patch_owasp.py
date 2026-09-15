import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Fix Flaw 1: JWT Expiration (OWASP A07)
# Replace jwt.encode in login
old_login = """    token = jwt.encode({"id": user.id, "role": user.role, "name": user.name, "email": user.email}, SECRET_KEY, algorithm=ALGORITHM)"""
new_login = """    exp = datetime.utcnow() + timedelta(hours=24)
    token = jwt.encode({"id": user.id, "role": user.role, "name": user.name, "email": user.email, "exp": exp}, SECRET_KEY, algorithm=ALGORITHM)"""
content = content.replace(old_login, new_login)

# Fix Flaw 2: Websocket IDOR / Broken Access Control (OWASP A01)
old_ws = """    user = get_user_by_token_for_ws(token, db)
    if not user:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return
        
    await manager.connect(websocket, incident_id)"""

new_ws = """    user = get_user_by_token_for_ws(token, db)
    if not user:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return
        
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc or (user.role == "Victim" and inc.reporter_id != user.id) or (user.role == "Expert" and inc.assigned_expert_id != user.id) or user.role == "Intern":
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return
        
    await manager.connect(websocket, incident_id)"""
content = content.replace(old_ws, new_ws)

# Fix Flaw 3: HTTP API IDOR (OWASP A01)
old_chat = """def get_chat(incident_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization: raise HTTPException(status_code=401)
    msgs = db.query(Message).filter(Message.incident_id == incident_id).all()"""

new_chat = """def get_chat(incident_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization: raise HTTPException(status_code=401)
    user = get_current_user(authorization.split(" ")[1], db)
    
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc or (user.role == "Victim" and inc.reporter_id != user.id) or (user.role == "Expert" and inc.assigned_expert_id != user.id) or user.role == "Intern":
        raise HTTPException(status_code=403, detail="Not authorized to view this incident chat")

    msgs = db.query(Message).filter(Message.incident_id == incident_id).all()"""
content = content.replace(old_chat, new_chat)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
