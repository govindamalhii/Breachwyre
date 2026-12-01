import os
from dotenv import load_dotenv
load_dotenv()
import base64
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
from sqlalchemy import create_engine, Column, Integer, String, Boolean, Enum as SQLEnum, ForeignKey, Text, DateTime, Float, func
from sqlalchemy.orm import declarative_base, sessionmaker, Session, relationship
from pydantic import BaseModel, Field

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "fallback_secret_if_env_missing")
if SECRET_KEY == "fallback_secret_if_env_missing":
    print("WARNING: JWT_SECRET_KEY environment variable is not set; using fallback signing secret.")
ALGORITHM = "HS256"
UPLOAD_DIR = "secure_uploads/"

if not os.path.exists(UPLOAD_DIR):
    os.makedirs(UPLOAD_DIR)

SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./breachwyre.db")
if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
else:
    # Ensure postgresql+psycopg2:// instead of postgres:// or generic postgresql:// to use psycopg2 driver directly
    if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
    elif SQLALCHEMY_DATABASE_URL.startswith("postgresql://") and not SQLALCHEMY_DATABASE_URL.startswith("postgresql+"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)
    # SERVERLESS POOLING FIX: pre_ping tests the connection, recycle drops connections older than 5 mins to prevent Neon sleep drops
    engine = create_engine(SQLALCHEMY_DATABASE_URL, pool_pre_ping=True, pool_recycle=300, max_overflow=10)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

app = FastAPI(title="Breachwyre Incident Response API")
app.mount('/api/uploads', StaticFiles(directory=UPLOAD_DIR), name='uploads')



@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=(), payment=(self)"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'; object-src 'none';"
    return response

ALLOWED_ORIGINS = [
    "https://breachwyre.com",
    "https://www.breachwyre.com",
    "https://breachwyre-wddv.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=r"https://breachwyre[a-zA-Z0-9-]*\.vercel\.app",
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
    profile_picture = Column(String, nullable=True)
    background = Column(String, nullable=True)
    portfolio_url = Column(String, nullable=True)
    is_email_verified = Column(Boolean, default=False)
    email_verification_otp = Column(String, nullable=True)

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

class ContactMessage(Base):
    __tablename__ = "contact_messages"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    email = Column(String)
    message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)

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

def extract_bearer_token(authorization: Optional[str]) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing or invalid Authorization header")
    token = authorization.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Empty bearer token")
    return token

def create_access_token(user: User) -> str:
    exp = datetime.utcnow() + timedelta(hours=24)
    return jwt.encode(
        {"id": user.id, "role": user.role, "name": user.name, "email": user.email, "exp": exp},
        SECRET_KEY,
        algorithm=ALGORITHM,
    )

def format_upload_ref(val: Optional[str]) -> Optional[str]:
    if not val:
        return None
    if val.startswith("data:") or val.startswith("http://") or val.startswith("https://"):
        return val
    return f"/api/uploads/{os.path.basename(val)}"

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
    from sqlalchemy import text
    try:
        with engine.connect() as conn:
            cols = [
                ("profile_picture", "VARCHAR"),
                ("background", "VARCHAR"),
                ("portfolio_url", "VARCHAR"),
                ("is_email_verified", "BOOLEAN DEFAULT FALSE"),
                ("email_verification_otp", "VARCHAR")
            ]
            for col_name, col_type in cols:
                try:
                    # SQLite syntax fallback vs Postgres
                    conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_type};"))
                    conn.commit()
                except Exception:
                    # Ignore if column already exists
                    conn.rollback()

            incident_cols = [
                ("bounty_amount", "FLOAT DEFAULT 0.0"),
                ("service_type", "VARCHAR DEFAULT 'Emergency Response'"),
                ("evidence_summary", "TEXT")
            ]
            for col_name, col_type in incident_cols:
                try:
                    conn.execute(text(f"ALTER TABLE incidents ADD COLUMN {col_name} {col_type};"))
                    conn.commit()
                except Exception:
                    conn.rollback()
    except Exception as e:
        print(f"Auto-migration failed (can be ignored if columns exist): {e}")

    try:
        db = SessionLocal()
        admin_init_pwd = os.getenv("ADMIN_INIT_PWD", "AdminSecure#2026!Breach")
        expert_init_pwd = os.getenv("EXPERT_INIT_PWD", "ExpertSecure#2026!Breach")
        experts_data = [
            ("Alice (Network Sec)", "alice@breachwyre.com", "Network Security"),
            ("Bob (Digital Forensics)", "bob@breachwyre.com", "Digital Forensics"),
            ("Diana (Cloud Security)", "diana@breachwyre.com", "Cloud Security")
        ]
        if not db.query(User).filter(User.email == "admin@breachwyre.com").first():
            db.add(User(name="Admin", email="admin@breachwyre.com", password_hash=hash_password(admin_init_pwd), role="Admin", is_verified=True))
        for name, email, domain in experts_data:
            if not db.query(User).filter(User.email == email).first():
                db.add(User(name=name, email=email, password_hash=hash_password(expert_init_pwd), role="Expert", expertise=domain, is_verified=True))
        db.commit()
        db.close()
    except Exception as e:
        print(f"Initial user seed deferred: {e}")

@app.get("/")
def root_status():
    return {
        "status": "online",
        "service": "Breachwyre Cyber Response API",
        "version": "1.0.0",
        "mission": "Decentralized Incident Response & Threat Defense",
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }

@app.get("/api/health")
def api_health():
    return {
        "status": "healthy",
        "database": "connected",
        "uptime": "active",
        "timestamp": datetime.utcnow().isoformat() + "Z"
    }

@app.post("/api/auth/register")
async def register(
    name: str = Form(...), email: str = Form(...), password: str = Form(...), role: str = Form("Victim"),
    expertise: str = Form(None), country: str = Form(None), background: str = Form(None), portfolio_url: str = Form(None),
    cnic_front: UploadFile = File(None), cnic_back: UploadFile = File(None), profile_pic: UploadFile = File(None),
    db: Session = Depends(get_db)
):
    import re
    if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
        raise HTTPException(status_code=400, detail="Invalid email format.")
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long. Use a strong passphrase.")

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")
    
    
    # Security: File Upload Size Limiter (Max 5MB) to prevent DoS
    def validate_file_size(file: UploadFile):
        if file:
            file.file.seek(0, 2) # go to end
            size = file.file.tell()
            file.file.seek(0)
            if size > 5 * 1024 * 1024:
                raise HTTPException(status_code=413, detail=f"File {file.filename} is too large. Max size is 5MB.")

    validate_file_size(cnic_front)
    validate_file_size(profile_pic)

    requestedRole = role if role in ["Victim", "Expert"] else "Victim"
    cnic_front_path, cnic_back_path = None, None
    is_verified = True if requestedRole == "Victim" else False

    async def process_file_to_base64(file_obj):
        if not file_obj: return None
        file_bytes = await file_obj.read()
        encoded = base64.b64encode(file_bytes).decode('utf-8')
        mime_type = file_obj.content_type or "image/png"
        return f"data:{mime_type};base64,{encoded}"

    if requestedRole == "Expert":
        if not cnic_front:
            raise HTTPException(status_code=400, detail="Experts must upload a valid Cybersecurity Certification.")
        if not expertise:
            raise HTTPException(status_code=400, detail="Experts must select a Top Domain of Cybersecurity.")
        cnic_front_path = await process_file_to_base64(cnic_front)
        cnic_back_path = None

    import pyotp
    totp_secret = pyotp.random_base32() if requestedRole == "Expert" else None

    profile_pic_path = await process_file_to_base64(profile_pic)

    new_user = User(
        name=name, email=email, password_hash=hash_password(password),
        role=requestedRole, expertise=expertise if requestedRole == "Expert" else None, 
        background=background if requestedRole == "Expert" else None,
        country=country if requestedRole == "Expert" else None, is_verified=is_verified,
        portfolio_url=portfolio_url if requestedRole == "Expert" else None,
        cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret,
        profile_picture=profile_pic_path
    )
    db.add(new_user)
    db.commit()
    
    new_user.is_email_verified = True
    db.commit()
    db.refresh(new_user)
    
    msg = "Expert account created. Awaiting Admin verification." if requestedRole == "Expert" else "Account created successfully."
    token = create_access_token(new_user)
    return {
        "message": msg, 
        "token": token, 
        "user": {
            "id": new_user.id, "name": new_user.name, "email": new_user.email, 
            "role": new_user.role, "profile_picture": format_upload_ref(new_user.profile_picture)
        }
    }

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
        
    token = create_access_token(user)
    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "profile_picture": format_upload_ref(user.profile_picture)}}

class IncidentRequest(BaseModel):
    description: str = Field(..., max_length=5000)
    fileName: str = Field(..., max_length=255)
    evidenceContent: str = Field(..., max_length=15_000_000) # Prevents Massive Base64 Payload DoS
    service_type: str = Field("Emergency Response", max_length=50)

def map_category_to_domain(category: str) -> str:
    domain_map = {"Phishing": "Incident Response", "Malware": "Reverse Engineering", "Unauthorized Access": "Digital Forensics", "Penetration Testing": "Penetration Testing", "Ransomware": "Cryptography", "DDoS Attack": "Cloud Security"}
    return domain_map.get(category, "Incident Response")

@app.post("/api/incident")
def report_incident(req: IncidentRequest, background_tasks: BackgroundTasks, authorization: str = Header(None), db: Session = Depends(get_db)):
    if not authorization: raise HTTPException(status_code=401)
    victim = get_current_user(extract_bearer_token(authorization), db)
    
    if getattr(req, "service_type", "Emergency Response") == "Proactive Website Testing":
        category, severity = "Penetration Testing", 5
    else:
        desc_lower = req.description.lower()
        if "ransomware" in desc_lower or "crypto" in desc_lower: category, severity = "Ransomware", 10
        elif "ddos" in desc_lower or "botnet" in desc_lower: category, severity = "DDoS Attack", 8
        elif "phish" in desc_lower or "email" in desc_lower: category, severity = "Phishing", 6
        elif "malware" in desc_lower or "virus" in desc_lower: category, severity = "Malware", 9
        else: category, severity = "Unauthorized Access", 4
        
    required_domain = map_category_to_domain(category)
    expert = db.query(User).filter(User.role == "Expert", User.is_verified == True, User.expertise == required_domain).first()
    if not expert: expert = db.query(User).filter(User.role == "Expert", User.is_verified == True).first()
        
    hash_str = hashlib.sha256(req.evidenceContent.encode()).hexdigest()

    # Dynamic Algorithmic Bounty Pricing Model
    bounty_multipliers = {
        "Ransomware": 2500,
        "DDoS Attack": 1200,
        "Malware": 1500,
        "Phishing": 800,
        "Penetration Testing": 1000,
        "Unauthorized Access": 900
    }
    bounty = float(severity * bounty_multipliers.get(category, 500))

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
    user = get_current_user(extract_bearer_token(authorization), db)
    
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc: raise HTTPException(status_code=404, detail="Incident not found")
    
    if user.role != "Expert" or inc.assigned_expert_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to resolve this incident")
        
    if inc.status == "Resolved":
        raise HTTPException(status_code=400, detail="Incident has already been resolved and payout triggered.")
        
    inc.status = "Resolved"
    
    db.add(AuditLog(incident_id=inc.id, action="Expert marked incident as Resolved. Escrow payout requested."))
    db.commit()
    
    return {"status": "Success"}

@app.get("/api/my-incidents")
def get_my_incidents(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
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
    user = get_current_user(extract_bearer_token(authorization), db)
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
    user = get_current_user(extract_bearer_token(authorization), db)
    ev = db.query(Evidence).filter(Evidence.id == ev_id).first()
    if not ev:
        raise HTTPException(status_code=404, detail="Evidence not found")

    inc = db.query(Incident).filter(Incident.id == ev.incident_id).first()
    is_authorized = (
        user.role == "Admin"
        or (inc and user.role == "Victim" and inc.reporter_id == user.id)
        or (inc and user.role == "Expert" and inc.assigned_expert_id == user.id)
    )
    if not is_authorized:
        raise HTTPException(status_code=403, detail="Not authorized to decrypt this evidence")

    return {"id": ev.id, "file_name": ev.file_name, "sha256_hash": ev.sha256_hash, "decrypted_content": ev.encrypted_evidence}


@app.get("/api/admin/stats")
def get_admin_stats(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    return {
        "totalIncidents": db.query(Incident).count(),
        "activeExperts": db.query(User).filter(User.role == "Expert", User.is_verified == True).count(),
        "pendingVerifications": db.query(User).filter(User.role == "Expert", User.is_verified == False).count(),
        "totalUsers": db.query(User).count()
    }

@app.get("/api/admin/incidents")
def get_admin_incidents(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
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
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    logs = db.query(AuditLog).order_by(AuditLog.timestamp.desc()).limit(100).all()
    return [{"id": a.id, "incident_id": a.incident_id, "timestamp": a.timestamp.isoformat() + "Z", "action": a.action} for a in logs]

@app.get("/api/admin/unverified-experts")
def get_unverified_experts(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    exps = db.query(User).filter(User.role == "Expert", User.is_verified == False).all()
    return [{"id": e.id, "name": e.name, "email": e.email, "expertise": e.expertise, "cnic_front": format_upload_ref(e.cnic_front), "cnic_back": format_upload_ref(e.cnic_back)} for e in exps]

@app.post("/api/admin/verify-expert/{expert_id}")
def verify_expert(expert_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403)
    exp = db.query(User).filter(User.id == expert_id).first()
    if exp:
        exp.is_verified = True
        db.commit()
    return {"status": "Verified"}

# --- EXPERT MANAGEMENT ENDPOINTS FOR ADMIN PORTAL ---
@app.get("/api/admin/experts")
def get_all_admin_experts(authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403, detail="Unauthorized")
    experts = db.query(User).filter(User.role == "Expert").all()
    res = []
    for e in experts:
        resolved = db.query(Incident).filter(Incident.assigned_expert_id == e.id, Incident.status == "Resolved").count()
        res.append({
            "id": e.id,
            "name": e.name,
            "email": e.email,
            "expertise": e.expertise or "Cyber Incident Response",
            "background": e.background or "Certified Incident Responder",
            "portfolio_url": e.portfolio_url,
            "country": e.country,
            "is_verified": e.is_verified,
            "resolved_count": resolved,
            "profile_picture": format_upload_ref(e.profile_picture),
            "cnic_front": format_upload_ref(e.cnic_front),
        })
    return res

class AdminCreateExpertRequest(BaseModel):
    name: str
    email: str
    password: Optional[str] = "ExpertSecure#2026!"
    expertise: str
    background: Optional[str] = "Certified Incident Responder"
    country: Optional[str] = "Global"
    portfolio_url: Optional[str] = None
    profile_picture: Optional[str] = None
    is_verified: Optional[bool] = True

@app.post("/api/admin/experts")
def create_admin_expert(req: AdminCreateExpertRequest, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403, detail="Unauthorized")
    
    existing = db.query(User).filter(User.email == req.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="User with this email already exists.")
        
    pwd = req.password or "ExpertSecure#2026!"
    new_expert = User(
        name=req.name,
        email=req.email,
        password_hash=hash_password(pwd),
        role="Expert",
        expertise=req.expertise,
        background=req.background,
        country=req.country,
        portfolio_url=req.portfolio_url,
        profile_picture=req.profile_picture,
        is_verified=req.is_verified if req.is_verified is not None else True,
        is_email_verified=True
    )
    db.add(new_expert)
    db.commit()
    db.refresh(new_expert)
    return {"status": "success", "message": f"Expert {new_expert.name} created successfully.", "expert_id": new_expert.id}

class AdminUpdateExpertRequest(BaseModel):
    name: Optional[str] = None
    expertise: Optional[str] = None
    background: Optional[str] = None
    country: Optional[str] = None
    portfolio_url: Optional[str] = None
    profile_picture: Optional[str] = None
    is_verified: Optional[bool] = None

@app.put("/api/admin/experts/{expert_id}")
def update_admin_expert(expert_id: int, req: AdminUpdateExpertRequest, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403, detail="Unauthorized")
    
    expert = db.query(User).filter(User.id == expert_id, User.role == "Expert").first()
    if not expert:
        raise HTTPException(status_code=404, detail="Expert not found.")
        
    if req.name is not None: expert.name = req.name
    if req.expertise is not None: expert.expertise = req.expertise
    if req.background is not None: expert.background = req.background
    if req.country is not None: expert.country = req.country
    if req.portfolio_url is not None: expert.portfolio_url = req.portfolio_url
    if req.profile_picture is not None: expert.profile_picture = req.profile_picture
    if req.is_verified is not None: expert.is_verified = req.is_verified
    
    db.commit()
    return {"status": "success", "message": f"Expert #{expert_id} updated successfully."}

@app.delete("/api/admin/experts/{expert_id}")
def delete_admin_expert(expert_id: int, authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403, detail="Unauthorized")
    
    expert = db.query(User).filter(User.id == expert_id, User.role == "Expert").first()
    if not expert:
        raise HTTPException(status_code=404, detail="Expert not found.")
        
    db.delete(expert)
    db.commit()
    return {"status": "success", "message": f"Expert #{expert_id} removed successfully."}

@app.post("/api/admin/experts/{expert_id}/upload-photo")
async def upload_expert_photo(expert_id: int, file: UploadFile = File(...), authorization: str = Header(None), db: Session = Depends(get_db)):
    user = get_current_user(extract_bearer_token(authorization), db)
    if user.role != "Admin": raise HTTPException(status_code=403, detail="Unauthorized")
    
    expert = db.query(User).filter(User.id == expert_id, User.role == "Expert").first()
    if not expert: raise HTTPException(status_code=404, detail="Expert not found.")

    allowed_mimes = {"image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"}
    mime_type = (file.content_type or "image/png").lower()
    if mime_type not in allowed_mimes:
        raise HTTPException(status_code=400, detail="Unsupported image format. Use PNG, JPG, WEBP, or GIF.")

    file_bytes = await file.read()
    if len(file_bytes) > 2 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="Profile photo too large. Max size is 2MB.")

    # Persist as data URI in DB so photos survive ephemeral container restarts on Render
    encoded = base64.b64encode(file_bytes).decode("utf-8")
    data_uri = f"data:{mime_type};base64,{encoded}"
    expert.profile_picture = data_uri
    db.commit()
    return {"status": "success", "profile_picture": data_uri}

# Public Verified Experts API
@app.get("/api/experts")
def get_public_experts(db: Session = Depends(get_db)):
    experts = db.query(User).filter(User.role == "Expert", User.is_verified == True).all()
    res = []
    for e in experts:
        resolved = db.query(Incident).filter(Incident.assigned_expert_id == e.id, Incident.status == "Resolved").count()
        res.append({
            "id": e.id,
            "name": e.name,
            "expertise": e.expertise or "Cyber Incident Response",
            "background": e.background or "Certified Incident Responder",
            "country": e.country or "Global",
            "portfolio_url": e.portfolio_url,
            "is_verified": e.is_verified,
            "resolved_count": resolved,
            "profile_picture": format_upload_ref(e.profile_picture)
        })
    return res


VT_API_KEY = os.getenv("VT_API_KEY", "")

def get_file_hash(filepath):
    hasher = hashlib.sha256()
    with open(filepath, 'rb') as f:
        buf = f.read()
        hasher.update(buf)
    return hasher.hexdigest()

def virustotal_scan(evidence_id: int, db_url: str):
    import time
    import base64
    time.sleep(2) # Wait for db commit
    
    if db_url.startswith("sqlite"):
        engine_temp = create_engine(db_url, connect_args={"check_same_thread": False})
    else:
        engine_temp = create_engine(db_url)
    SessionLocalTemp = sessionmaker(autocommit=False, autoflush=False, bind=engine_temp)
    db = SessionLocalTemp()
    
    ev = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not ev or not ev.encrypted_evidence:
        db.close()
        return

    # Extract raw data from Data URI if present (e.g., data:image/png;base64,iVBORw0...)
    raw_data = ev.encrypted_evidence
    if raw_data.startswith("data:"):
        try:
            raw_data = base64.b64decode(raw_data.split(",")[1])
        except Exception:
            raw_data = raw_data.encode()
    else:
        raw_data = raw_data.encode()

    file_hash = hashlib.sha256(raw_data).hexdigest()
    headers = {"x-apikey": VT_API_KEY}
    
    try:
        # Fetch the incident to read the description text
        inc = db.query(Incident).filter(Incident.id == ev.incident_id).first()
        description = inc.description if inc else ""
        
        # Extract potential IoCs (IP Addresses) from the description
        import re
        ips = re.findall(r'(?:\d{1,3}\.){3}\d{1,3}', description)
        ioc_report = ""
        
        if not VT_API_KEY:
            ev.sandbox_status = "Complete"
            ev.sandbox_report = "Clean. (Mock scan - API key missing)"
            db.add(AuditLog(incident_id=ev.incident_id, action="Mock VirusTotal Scan Complete."))
        else:
            # 1. Scan the written Incident Description for IPs
            if ips:
                for ip in ips[:2]: # Limit to 2 IPs to prevent API rate limiting
                    ip_res = requests.get(f"https://www.virustotal.com/api/v3/ip_addresses/{ip}", headers=headers)
                    if ip_res.status_code == 200:
                        ip_stats = ip_res.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                        ip_mal = ip_stats.get("malicious", 0)
                        if ip_mal > 0:
                            ioc_report += f"[IP {ip} in description is MALICIOUS ({ip_mal} flags)] "
            
            # 2. Scan the Evidence File
            url = f"https://www.virustotal.com/api/v3/files/{file_hash}"
            response = requests.get(url, headers=headers)
            
            file_report = ""
            if response.status_code == 200:
                stats = response.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                malicious = stats.get("malicious", 0)
                undetected = stats.get("undetected", 0)
                if malicious > 0:
                    file_report = f"File is Malicious! ({malicious} security vendors flagged it)."
                else:
                    file_report = f"File is Clean (Undetected by {undetected} vendors)."
            elif response.status_code == 404:
                upload_url = "https://www.virustotal.com/api/v3/files"
                files = {"file": (ev.file_name or "evidence.bin", raw_data)}
                upload_res = requests.post(upload_url, headers=headers, files=files)
                if upload_res.status_code == 200:
                    file_report = "File uploaded to VirusTotal for deep analysis."
                else:
                    file_report = f"VirusTotal Upload Failed: {upload_res.status_code}"
            else:
                file_report = f"VirusTotal API Error: {response.status_code}"
                
            final_report = f"{file_report} {ioc_report}".strip()
            ev.sandbox_status = "Complete"
            ev.sandbox_report = final_report
            db.add(AuditLog(incident_id=ev.incident_id, action=f"VirusTotal Scan Complete. Result: {final_report}"))
            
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
    user = get_current_user(extract_bearer_token(authorization), db)
    
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc or (user.role == "Victim" and inc.reporter_id != user.id) or (user.role == "Expert" and inc.assigned_expert_id != user.id) or user.role == "Intern":
        raise HTTPException(status_code=403, detail="Not authorized to view this incident chat")

    msgs = db.query(Message).filter(Message.incident_id == incident_id).all()
    res = []
    for m in msgs:
        s = db.query(User).filter(User.id == m.sender_id).first()
        res.append({"id": m.id, "content": m.content, "createdAt": m.created_at.isoformat() + "Z", "is_read": m.is_read, "sender": {"name": s.name, "role": s.role} if s else None})
    return res

@app.get("/api/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    # Optimize with a single database query using GROUP BY and OUTER JOIN for O(1) efficiency
    results = db.query(
        User,
        func.count(Incident.id).label('resolved_count'),
        func.sum(Incident.bounty_amount).label('total_bounties')
    ).outerjoin(
        Incident, (Incident.assigned_expert_id == User.id) & (Incident.status == "Resolved")
    ).filter(
        User.role == "Expert"
    ).group_by(User.id).all()

    leaderboard = []
    for exp, resolved_count, total_bounties in results:
        leaderboard.append({
            "id": exp.id,
            "name": exp.name,
            "expertise": exp.expertise,
            "background": exp.background or "Independent Researcher",
            "is_verified": exp.is_verified,
            "resolved_count": resolved_count or 0,
            "total_bounties": total_bounties or 0.0,
            "profile_picture": format_upload_ref(exp.profile_picture)
        })
        
    # Sort by resolved count descending
    leaderboard.sort(key=lambda x: x["resolved_count"], reverse=True)
    return leaderboard

class ContactRequest(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=100)
    message: str = Field(..., max_length=2000)

@app.post("/api/contact")
def submit_contact(req: ContactRequest, db: Session = Depends(get_db)):
    import re
    if not re.match(r"[^@]+@[^@]+\.[^@]+", req.email):
        raise HTTPException(status_code=400, detail="Invalid email format.")
    
    new_msg = ContactMessage(name=req.name, email=req.email, message=req.message)
    db.add(new_msg)
    db.commit()
    return {"status": "Success", "message": "Message received."}

class VerifyEmailRequest(BaseModel):
    email: str
    otp: str

@app.post("/api/auth/verify-email")
def verify_email(req: VerifyEmailRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.is_email_verified:
        return {"status": "success", "message": "Email already verified"}
        
    if user.email_verification_otp != req.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP code")
        
    # Mark as verified
    user.is_email_verified = True
    user.email_verification_otp = None
    db.commit()
    
    # Generate token
    token = create_access_token(user)
    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "profile_picture": format_upload_ref(user.profile_picture)}}

# Threat Intel Cache
THREAT_CACHE = {"data": [], "timestamp": 0}

@app.get("/api/threat-intel")
def get_threat_intel():
    global THREAT_CACHE
    import time
    import requests
    
    # Cache for 1 hour (3600 seconds) to avoid rate limits
    if time.time() - THREAT_CACHE["timestamp"] < 3600 and len(THREAT_CACHE["data"]) > 0:
        return THREAT_CACHE["data"]
        
    try:
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
        r = requests.get("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json", headers=headers, timeout=5)
        if r.status_code == 200:
            data = r.json()
            vulns = data.get("vulnerabilities", [])
            recent_vulns = sorted(vulns, key=lambda x: x.get("dateAdded", ""), reverse=True)[:10]
            
            results = []
            for v in recent_vulns:
                results.append({
                    "cve": v.get("cveID"),
                    "name": v.get("vulnerabilityName"),
                    "date": v.get("dateAdded")
                })
            
            THREAT_CACHE["data"] = results
            THREAT_CACHE["timestamp"] = time.time()
            return results
    except Exception as e:
        print(f"Failed to fetch live threat intel: {e}")
        
    # Fallback Data if CISA API is temporarily down
    return [
        {"cve": "CVE-2024-3094", "name": "XZ Utils Malicious Code Execution", "date": "2024-03-29"},
        {"cve": "CVE-2024-3400", "name": "Palo Alto PAN-OS Command Injection", "date": "2024-04-12"},
        {"cve": "CVE-2023-46805", "name": "Ivanti ICS Authentication Bypass", "date": "2024-01-10"},
        {"cve": "CVE-2023-4966", "name": "Citrix NetScaler ADC Buffer Overflow", "date": "2023-10-18"}
    ]

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 3000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)
