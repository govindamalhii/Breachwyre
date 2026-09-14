import os
from dotenv import load_dotenv
load_dotenv()
import shutil
import random
import bcrypt
import uuid
import requests
import hashlib
from collections import defaultdict
import jwt
import asyncio
import time
from typing import List, Optional, Dict
from datetime import datetime, timedelta
from fastapi import FastAPI, UploadFile, File, Form, Depends, HTTPException, status, WebSocket, WebSocketDisconnect, Header, BackgroundTasks
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Boolean, Enum as SQLEnum, ForeignKey, Text, DateTime, Float
from sqlalchemy.orm import declarative_base, sessionmaker, Session, relationship
from pydantic import BaseModel
import hashlib

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "fallback_secret_if_env_missing")
ALGORITHM = "HS256"
UPLOAD_DIR = "secure_uploads/"

if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./breachwyre.db")
if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
else:
    # Ensure postgresql:// instead of postgres:// for SQLAlchemy 1.4+
    if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql://", 1)
    engine = create_engine(SQLALCHEMY_DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

app = FastAPI(title="Breachwyre Incident Response API")
app.mount('/api/uploads', StaticFiles(directory=UPLOAD_DIR), name='uploads')


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String)
    expertise = Column(String, nullable=True)
    is_verified = Column(Boolean, default=False)
    cnic_front = Column(String, nullable=True)
    cnic_back = Column(String, nullable=True)
    country = Column(String, nullable=True)
    totp_secret = Column(String, nullable=True)

class Incident(Base):
    __tablename__ = "incidents"
    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id"))
    assigned_expert_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    description = Column(Text, nullable=False)
    category = Column(String)
    severity = Column(Integer)
    bounty_amount = Column(Float, default=0.0)
    status = Column(String, default="In Progress")
    created_at = Column(DateTime, default=datetime.utcnow)

class Evidence(Base):
    __tablename__ = "evidence"
    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"))
    file_name = Column(String)
    sha256_hash = Column(String)
    encrypted_evidence = Column(Text)
    sandbox_status = Column(String, default="Pending Scan")
    sandbox_report = Column(Text, nullable=True)

class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"))
    timestamp = Column(DateTime, default=datetime.utcnow)
    action = Column(String)

class Message(Base):
    __tablename__ = "messages"
    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"))
    sender_id = Column(Integer, ForeignKey("users.id"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_read = Column(Boolean, default=False)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode('utf-8'), hashed.encode('utf-8'))

def get_current_user(token: str, db: Session) -> User:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("id")
        user = db.query(User).filter(User.id == user_id).first()
        if user is None: raise HTTPException(status_code=401)
        return user
    except:
        raise HTTPException(status_code=401)

def get_user_by_token_for_ws(token: str, db: Session):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return db.query(User).filter(User.id == payload.get("id")).first()
    except:
        return None

def secure_filename(filename: str) -> str:
    basename = os.path.basename(filename)
    safe_name = "".join([c for c in basename if c.isalpha() or c.isdigit() or c in ' .-_']).rstrip()
    return f"{uuid.uuid4().hex[:8]}_{safe_name}"

@app.on_event("startup")
def seed_experts():
    db = SessionLocal()
    experts_data = [
        ("Alice (Network Sec)", "alice@breachwyre.com", "Network Security"),
        ("Bob (Digital Forensics)", "bob@breachwyre.com", "Digital Forensics"),
        ("Diana (Cloud Security)", "diana@breachwyre.com", "Cloud Security")
    ]
    if not db.query(User).filter(User.email == "admin@breachwyre.com").first():
        db.add(User(name="Admin", email="admin@breachwyre.com", password_hash=hash_password("admin@123"), role="Admin", is_verified=True))
    for name, email, domain in experts_data:
        if not db.query(User).filter(User.email == email).first():
            db.add(User(name=name, email=email, password_hash=hash_password("expert@123"), role="Expert", expertise=domain, is_verified=True))
    db.commit()
    db.close()

@app.post("/api/auth/register")
async def register(
    name: str = Form(...), email: str = Form(...), password: str = Form(...), role: str = Form("Victim"),
    expertise: str = Form(None), country: str = Form(None), cnic_front: UploadFile = File(None), cnic_back: UploadFile = File(None),
    db: Session = Depends(get_db)
):
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    
    requestedRole = role if role in ["Victim", "Expert", "Intern"] else "Victim"
    cnic_front_path, cnic_back_path = None, None
    is_verified = True if requestedRole in ["Victim", "Intern"] else False

    if requestedRole == "Expert":
        if not cnic_front or not cnic_back:
            raise HTTPException(status_code=400, detail="Experts must upload Government ID front and back.")
        cnic_front_path = os.path.join(UPLOAD_DIR, secure_filename(cnic_front.filename))
        cnic_back_path = os.path.join(UPLOAD_DIR, secure_filename(cnic_back.filename))
        with open(cnic_front_path, "wb") as buffer: shutil.copyfileobj(cnic_front.file, buffer)
        with open(cnic_back_path, "wb") as buffer: shutil.copyfileobj(cnic_back.file, buffer)

    import pyotp
    totp_secret = pyotp.random_base32() if requestedRole == "Expert" else None

    new_user = User(
        name=name, email=email, password_hash=hash_password(password),
        role=requestedRole, expertise=expertise if requestedRole in ["Expert", "Intern"] else None, 
        country=country if requestedRole == "Intern" else None, is_verified=is_verified,
        cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret
    )
    db.add(new_user)
    db.commit()
    
    msg = "Expert account created. Awaiting Admin verification." if requestedRole == "Expert" else "Account created successfully."
    return {"message": msg, "userId": new_user.id}

class LoginRequest(BaseModel):
    email: str
    password: str

@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user or not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password.")
        
    if user.role == "Expert" and not user.is_verified:
        raise HTTPException(status_code=403, detail="Your expert account is pending Administrator review.")
        
    exp = datetime.utcnow() + timedelta(hours=24)
    token = jwt.encode({"id": user.id, "role": user.role, "name": user.name, "email": user.email, "exp": exp}, SECRET_KEY, algorithm=ALGORITHM)
    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role}}

class IncidentRequest(BaseModel):
    description: str
    fileName: str
    evidenceContent: str

def map_category_to_domain(category: str) -> str:
    domain_map = {"Phishing": "Phishing", "Malware": "Malware Analysis", "Unauthorized Access": "Unauthorized Access"}
    return domain_map.get(category, "Incident Response")

@app.post("/api/incident")
def report_incident(req: IncidentRequest, background_tasks: BackgroundTasks, authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization: raise HTTPException(status_code=401)
    victim = get_current_user(authorization.split(" ")[1], db)
    
    desc_lower = req.description.lower()
    if "phish" in desc_lower or "email" in desc_lower: category, severity = "Phishing", random.randint(6, 8)
    elif "malware" in desc_lower or "virus" in desc_lower: category, severity = "Malware", random.randint(8, 10)
    else: category, severity = "Unauthorized Access", random.randint(3, 5)
        
    required_domain = map_category_to_domain(category)
    expert = db.query(User).filter(User.role == "Expert", User.is_verified == True, User.expertise == required_domain).first()
    if not expert: expert = db.query(User).filter(User.role == "Expert", User.is_verified == True).first()
        
    hash_str = hashlib.sha256(req.evidenceContent.encode()).hexdigest()

    bounty = 0.0
    if category == "Phishing": bounty = float(severity * 500)
    elif category == "Malware": bounty = float(severity * 1000)
    else: bounty = float(severity * 750)

    new_incident = Incident(reporter_id=victim.id, description=req.description, category=category, severity=severity, bounty_amount=bounty, assigned_expert_id=expert.id if expert else None)
    db.add(new_incident)
    db.commit()
    db.refresh(new_incident)

    db.add(AuditLog(incident_id=new_incident.id, action="Incident reported securely by Client."))
    db.commit()

    new_ev = Evidence(incident_id=new_incident.id, file_name=req.fileName, sha256_hash=hash_str, encrypted_evidence=req.evidenceContent, sandbox_status="Scanning...") 
    db.add(new_ev)
    db.commit()
    db.refresh(new_ev)

    db.add(AuditLog(incident_id=new_incident.id, action=f"Evidence '{req.fileName}' securely uploaded and queued for AI Sandbox."))
    
    assigned_name = expert.name if expert else "Pending"
    db.add(AuditLog(incident_id=new_incident.id, action=f"Case algorithmically assigned to Expert: {assigned_name} (Escrow Quote: ${bounty:,.2f})"))
    db.commit()

    background_tasks.add_task(virustotal_scan, new_ev.id, SQLALCHEMY_DATABASE_URL)
    return { "status": "Success", "incident_id": new_incident.id }


@app.post("/api/incident/{incident_id}/resolve")
def resolve_incident(incident_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization: raise HTTPException(status_code=401)
    user = get_current_user(authorization.split(" ")[1], db)
    
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc: raise HTTPException(status_code=404, detail="Incident not found")
    
    if user.role != "Expert" or inc.assigned_expert_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to resolve this incident")
        
    inc.status = "Resolved"
    
    db.add(AuditLog(incident_id=inc.id, action="Expert marked incident as Resolved. Escrow payout requested."))
    db.commit()
    
    return {"status": "Success"}

@app.get("/api/my-incidents")
def get_my_incidents(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    incs = db.query(Incident).filter(Incident.reporter_id == user.id).all()
    res = []
    for inc in incs:
        evs = db.query(Evidence).filter(Evidence.incident_id == inc.id).all()
        exp = db.query(User).filter(User.id == inc.assigned_expert_id).first()
        res.append({
            "id": inc.id, "category": inc.category, "severity": inc.severity, "status": inc.status, "createdAt": inc.created_at,
            "assignedExpert": {"name": exp.name} if exp else None,
            "bounty_amount": inc.bounty_amount,
            "evidence": [{"id": e.id, "file_name": e.file_name, "sandbox_status": e.sandbox_status, "sandbox_report": e.sandbox_report} for e in evs],
            "audit_logs": [{"timestamp": a.timestamp, "action": a.action} for a in db.query(AuditLog).filter(AuditLog.incident_id == inc.id).order_by(AuditLog.timestamp).all()]
        })
    return res

@app.get("/api/expert/incidents")
def get_expert_incidents(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    incs = db.query(Incident).filter(Incident.assigned_expert_id == user.id).all()
    res = []
    for inc in incs:
        evs = db.query(Evidence).filter(Evidence.incident_id == inc.id).all()
        rep = db.query(User).filter(User.id == inc.reporter_id).first()
        res.append({
            "id": inc.id, "description": inc.description, "category": inc.category, "severity": inc.severity, "status": inc.status, "createdAt": inc.created_at,
            "reporter": {"name": rep.name, "email": rep.email} if rep else None,
            "evidence": [{"id": e.id, "file_name": e.file_name, "sandbox_status": e.sandbox_status, "sandbox_report": e.sandbox_report} for e in evs],
            "audit_logs": [{"timestamp": a.timestamp, "action": a.action} for a in db.query(AuditLog).filter(AuditLog.incident_id == inc.id).order_by(AuditLog.timestamp).all()]
        })
    return res

@app.get("/api/evidence/{ev_id}/decrypt")
def decrypt_evidence(ev_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    ev = db.query(Evidence).filter(Evidence.id == ev_id).first()
    if not ev: raise HTTPException(status_code=404)
    return {"id": ev.id, "file_name": ev.file_name, "sha256_hash": ev.sha256_hash, "decrypted_content": ev.encrypted_evidence}


@app.get("/api/admin/stats")
def get_admin_stats(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    return {
        "totalIncidents": db.query(Incident).count(),
        "activeExperts": db.query(User).filter(User.role == "Expert", User.is_verified == True).count(),
        "pendingVerifications": db.query(User).filter(User.role == "Expert", User.is_verified == False).count(),
        "totalUsers": db.query(User).count()
    }

@app.get("/api/admin/incidents")
def get_admin_incidents(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    incs = db.query(Incident).order_by(Incident.created_at.desc()).all()
    if not incs: return []
    
    user_ids = {i.reporter_id for i in incs} | {i.assigned_expert_id for i in incs if i.assigned_expert_id}
    users = db.query(User).filter(User.id.in_(user_ids)).all() if user_ids else []
    u_map = {u.id: u.name for u in users}
    
    res = []
    for inc in incs:
        res.append({
            "id": inc.id, "category": inc.category, "severity": inc.severity, "status": inc.status, "createdAt": inc.created_at.isoformat() + "Z",
            "reporter": {"name": u_map.get(inc.reporter_id)},
            "assignedExpert": {"name": u_map.get(inc.assigned_expert_id)} if inc.assigned_expert_id else None
        })
    return res

@app.get("/api/admin/auditlogs")
def get_admin_auditlogs(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(100).all()
    return [{"id": a.id, "incident_id": a.incident_id, "timestamp": a.timestamp.isoformat() + "Z", "action": a.action} for a in logs]

@app.get("/api/admin/unverified-experts")
def get_unverified_experts(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    exps = db.query(User).filter(User.role == "Expert", User.is_verified == False).all()
    return [{"id": e.id, "name": e.name, "email": e.email, "expertise": e.expertise, "cnic_front": f"/api/uploads/{os.path.basename(e.cnic_front)}" if e.cnic_front else None, "cnic_back": f"/api/uploads/{os.path.basename(e.cnic_back)}" if e.cnic_back else None} for e in exps]

@app.post("/api/admin/verify-expert/{expert_id}")
def verify_expert(expert_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(authorization.split(" ")[1], db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    exp = db.query(User).filter(User.id == expert_id).first()
    if exp:
        exp.is_verified = True
        db.commit()
    return {"status": "Verified"}


VT_API_KEY = os.getenv("VT_API_KEY", "")

def get_file_hash(filepath):
    hasher = hashlib.sha256()
    with open(filepath, 'rb') as f:
        buf = f.read()
        hasher.update(buf)
    return hasher.hexdigest()

def virustotal_scan(evidence_id: int, db_url: str):
    import time
    time.sleep(2) # Wait for db commit
    
    if db_url.startswith("sqlite"):
        engine_temp = create_engine(db_url, connect_args={"check_same_thread": False})
    else:
        engine_temp = create_engine(db_url)
    SessionLocalTemp = sessionmaker(autocommit=False, autoflush=False, bind=engine_temp)
    db = SessionLocalTemp()
    
    ev = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not ev or not ev.file_name:
        db.close()
        return

    filepath = os.path.join(UPLOAD_DIR, ev.file_name)
    if not os.path.exists(filepath):
        ev.sandbox_status = "Error"
        ev.sandbox_report = "File not found on disk."
        db.commit()
        db.close()
        return
        
    file_hash = get_file_hash(filepath)
    headers = {"x-apikey": VT_API_KEY}
    
    try:
        url = f"https://www.virustotal.com/api/v3/files/{file_hash}"
        response = requests.get(url, headers=headers)
        
        if response.status_code == 200:
            stats = response.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
            malicious = stats.get("malicious", 0)
            undetected = stats.get("undetected", 0)
            
            if malicious > 0:
                report = f"Malicious! ({malicious} security vendors flagged this file)"
            else:
                report = f"Clean. (Undetected by {undetected} security vendors)"
                
            ev.sandbox_status = "Complete"
            ev.sandbox_report = report
            db.add(AuditLog(incident_id=ev.incident_id, action=f"VirusTotal Scan Complete. Result: {report}"))
        elif response.status_code == 404:
            # File not in VT DB, upload it for analysis
            upload_url = "https://www.virustotal.com/api/v3/files"
            with open(filepath, "rb") as f:
                files = {"file": (os.path.basename(filepath), f)}
                upload_res = requests.post(upload_url, headers=headers, files=files)
            
            if upload_res.status_code == 200:
                ev.sandbox_status = "Complete"
                ev.sandbox_report = "File uploaded to VirusTotal for deep analysis."
                db.add(AuditLog(incident_id=ev.incident_id, action="File sent to VirusTotal API for deep zero-day analysis."))
            else:
                ev.sandbox_status = "Error"
                ev.sandbox_report = f"VirusTotal Upload Failed: {upload_res.status_code}"
        else:
            ev.sandbox_status = "Error"
            ev.sandbox_report = f"VirusTotal API Error: {response.status_code}"
    except Exception as e:
        ev.sandbox_status = "Error"
        ev.sandbox_report = f"Sandbox Exception: {str(e)}"
    
    db.commit()
    db.close()


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[int, List[WebSocket]] = {}

    async def connect(self, websocket: WebSocket, incident_id: int):
        await websocket.accept()
        if incident_id not in self.active_connections:
            self.active_connections[incident_id] = []
        self.active_connections[incident_id].append(websocket)

    def disconnect(self, websocket: WebSocket, incident_id: int):
        if incident_id in self.active_connections:
            self.active_connections[incident_id].remove(websocket)

    async def broadcast_to_incident(self, message: dict, incident_id: int):
        if incident_id in self.active_connections:
            for connection in self.active_connections[incident_id]:
                await connection.send_json(message)

manager = ConnectionManager()

@app.websocket("/api/incident/{incident_id}/ws")
async def websocket_endpoint(websocket: WebSocket, incident_id: int, token: str = None):
    db = SessionLocal()
    user = get_user_by_token_for_ws(token, db)
    if not user:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return
        
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc or (user.role == "Victim" and inc.reporter_id != user.id) or (user.role == "Expert" and inc.assigned_expert_id != user.id) or user.role == "Intern":
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        db.close()
        return
        
    await manager.connect(websocket, incident_id)
    try:
        import json
        while True:
            raw_data = await websocket.receive_text()
            try:
                data = json.loads(raw_data)
            except:
                data = {"type": "chat", "content": raw_data} # Fallback for old clients
                
            if data.get("type") == "read":
                msg_id = data.get("message_id")
                msg = db.query(Message).filter(Message.id == msg_id).first()
                if msg and msg.sender_id != user.id:
                    msg.is_read = True
                    db.commit()
                    await manager.broadcast_to_incident({"type": "read_receipt", "message_id": msg_id}, incident_id)
            else:
                new_msg = Message(incident_id=incident_id, sender_id=user.id, content=data.get("content", ""))
                db.add(new_msg)
                db.commit()
                
                payload = {
                    "type": "chat",
                    "id": new_msg.id,
                    "content": new_msg.content,
                    "createdAt": new_msg.created_at.isoformat() + "Z",
                    "is_read": False,
                    "sender": {"name": user.name, "role": user.role}
                }
                await manager.broadcast_to_incident(payload, incident_id)
    except WebSocketDisconnect:
        manager.disconnect(websocket, incident_id)
    finally:
        db.close()

@app.get("/api/incident/{incident_id}/chat")
def get_chat(incident_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization: raise HTTPException(status_code=401)
    user = get_current_user(authorization.split(" ")[1], db)
    
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc or (user.role == "Victim" and inc.reporter_id != user.id) or (user.role == "Expert" and inc.assigned_expert_id != user.id) or user.role == "Intern":
        raise HTTPException(status_code=403, detail="Not authorized to view this incident chat")

    msgs = db.query(Message).filter(Message.incident_id == incident_id).all()
    res = []
    for m in msgs:
        s = db.query(User).filter(User.id == m.sender_id).first()
        res.append({"id": m.id, "content": m.content, "createdAt": m.created_at.isoformat() + "Z", "is_read": m.is_read, "sender": {"name": s.name, "role": s.role} if s else None})
    return res

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=3000)

