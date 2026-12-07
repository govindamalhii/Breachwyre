"""SQLAlchemy ORM models, database dependency, idempotent migrations, and initial lead seeding."""

import os
from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    inspect,
    text,
)
from app.core.config import Base, SessionLocal, engine


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="Victim")  # Victim (Client), Expert (Team Specialist), Admin (Team Lead)
    expertise = Column(String, nullable=True)
    is_verified = Column(Boolean, default=True)
    cnic_front = Column(String, nullable=True)
    cnic_back = Column(String, nullable=True)
    country = Column(String, nullable=True)
    totp_secret = Column(String, nullable=True)
    profile_picture = Column(String, nullable=True)
    background = Column(String, nullable=True)
    portfolio_url = Column(String, nullable=True)
    is_email_verified = Column(Boolean, default=True)
    email_verification_otp = Column(String, nullable=True)
    team_title = Column(String, nullable=True)
    is_core_team = Column(Boolean, default=False)


class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id"))
    assigned_expert_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String, nullable=True)
    description = Column(Text, nullable=False)
    category = Column(String, default="General Security")
    service_type = Column(String, default="Incident Triage")
    target_scope = Column(String, nullable=True)
    severity = Column(Integer, default=5)
    bounty_amount = Column(Float, default=0.0)
    status = Column(String, default="Submitted")  # Submitted, Triaged, In Progress, Verification, Resolved
    evidence_summary = Column(Text, nullable=True)
    ai_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)


class Finding(Base):
    __tablename__ = "findings"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), index=True)
    author_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    title = Column(String, nullable=False)
    severity = Column(String, default="Medium")  # Critical, High, Medium, Low, Info
    affected_asset = Column(String, nullable=True)
    description = Column(Text, nullable=False)
    recommendation = Column(Text, nullable=False)
    status = Column(String, default="Open")  # Open, Fixed, Verified
    created_at = Column(DateTime, default=datetime.utcnow)


class Evidence(Base):
    __tablename__ = "evidence"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), index=True)
    file_name = Column(String)
    sha256_hash = Column(String)
    encrypted_evidence = Column(Text)
    sandbox_status = Column(String, default="Pending Scan")
    sandbox_report = Column(Text, nullable=True)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"), index=True)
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
    incident_id = Column(Integer, ForeignKey("incidents.id"), index=True)
    sender_id = Column(Integer, ForeignKey("users.id"))
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    is_read = Column(Boolean, default=False)


class AwarenessProgress(Base):
    __tablename__ = "awareness_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    session_key = Column(String, nullable=True, index=True)
    module_id = Column(String, nullable=False)
    selected_option = Column(Integer, nullable=False)
    is_correct = Column(Boolean, default=False)
    completed_at = Column(DateTime, default=datetime.utcnow)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def run_migrations() -> None:
    """Ensure all tables and newly added columns exist cleanly across SQLite and PostgreSQL."""
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)

    user_cols = {c["name"] for c in inspector.get_columns("users")} if inspector.has_table("users") else set()
    incident_cols = {c["name"] for c in inspector.get_columns("incidents")} if inspector.has_table("incidents") else set()

    migrations = []
    user_additions = [
        ("profile_picture", "VARCHAR"),
        ("background", "VARCHAR"),
        ("portfolio_url", "VARCHAR"),
        ("is_email_verified", "BOOLEAN DEFAULT TRUE"),
        ("email_verification_otp", "VARCHAR"),
        ("team_title", "VARCHAR"),
        ("is_core_team", "BOOLEAN DEFAULT FALSE"),
    ]
    for col, col_type in user_additions:
        if col not in user_cols:
            migrations.append(f"ALTER TABLE users ADD COLUMN {col} {col_type}")

    incident_additions = [
        ("title", "VARCHAR"),
        ("bounty_amount", "FLOAT DEFAULT 0.0"),
        ("service_type", "VARCHAR DEFAULT 'Incident Triage'"),
        ("target_scope", "VARCHAR"),
        ("evidence_summary", "TEXT"),
        ("ai_summary", "TEXT"),
    ]
    for col, col_type in incident_additions:
        if col not in incident_cols:
            migrations.append(f"ALTER TABLE incidents ADD COLUMN {col} {col_type}")

    if not migrations:
        return

    with engine.connect() as conn:
        for stmt in migrations:
            try:
                conn.execute(text(stmt))
                conn.commit()
            except Exception:
                conn.rollback()


def seed_core_team() -> None:
    """Ensure the primary Team Lead account exists so team members can be added from Admin."""
    from app.core.security import hash_password

    db = SessionLocal()
    try:
        admin_pwd = os.getenv("ADMIN_INIT_PWD", "AdminSecure#2026!Breach")
        lead = db.query(User).filter(User.email == "admin@breachwyre.com").first()
        if not lead:
            db.add(
                User(
                    name="Govinda Malhi",
                    email="admin@breachwyre.com",
                    password_hash=hash_password(admin_pwd),
                    role="Admin",
                    expertise="Security Architecture & Incident Coordination",
                    team_title="Project Lead",
                    background="Leads the Breachwyre team, reviews specialist accounts, and coordinates service requests.",
                    country="Pakistan",
                    is_verified=True,
                    is_email_verified=True,
                    is_core_team=True,
                )
            )
            db.commit()
    except Exception as exc:
        print(f"Initial lead setup deferred: {exc}")
        db.rollback()
    finally:
        db.close()
