"""Normalized SQLAlchemy ORM models, relationships, and clean database initialization."""

import os
from datetime import datetime
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    inspect,
    text,
)
from sqlalchemy.orm import relationship

from app.core.config import Base, SessionLocal, engine


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False, index=True)
    email = Column(String(180), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(24), nullable=False, default="Client", index=True)  # Client | Specialist | Admin
    specialty = Column(String(140), nullable=True)
    title = Column(String(120), nullable=True)
    bio = Column(Text, nullable=True)
    avatar_url = Column(Text, nullable=True)
    is_approved = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    submitted_requests = relationship(
        "ServiceRequest",
        foreign_keys="ServiceRequest.client_id",
        back_populates="client",
        cascade="all, delete-orphan",
    )
    assigned_requests = relationship(
        "ServiceRequest",
        foreign_keys="ServiceRequest.specialist_id",
        back_populates="specialist",
    )


class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    specialist_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(180), nullable=False)
    service_type = Column(String(80), nullable=False, default="Incident Triage")
    target_scope = Column(String(255), nullable=True)
    category = Column(String(80), nullable=False, default="General Security")
    severity = Column(Integer, nullable=False, default=5)
    status = Column(String(32), nullable=False, default="Submitted", index=True)
    description = Column(Text, nullable=False)
    triage_note = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    client = relationship("User", foreign_keys=[client_id], back_populates="submitted_requests")
    specialist = relationship("User", foreign_keys=[specialist_id], back_populates="assigned_requests")
    findings = relationship(
        "Finding",
        back_populates="request",
        cascade="all, delete-orphan",
        order_by="desc(Finding.created_at)",
    )
    attachments = relationship(
        "Attachment",
        back_populates="request",
        cascade="all, delete-orphan",
        order_by="asc(Attachment.created_at)",
    )
    messages = relationship(
        "CaseMessage",
        back_populates="request",
        cascade="all, delete-orphan",
        order_by="asc(CaseMessage.created_at)",
    )
    activity_logs = relationship(
        "ActivityLog",
        back_populates="request",
        cascade="all, delete-orphan",
        order_by="asc(ActivityLog.created_at)",
    )


class Finding(Base):
    __tablename__ = "findings"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    author_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    title = Column(String(200), nullable=False)
    severity = Column(String(20), nullable=False, default="Medium")  # Critical | High | Medium | Low | Info
    affected_asset = Column(String(200), nullable=True)
    description = Column(Text, nullable=False)
    recommendation = Column(Text, nullable=False)
    status = Column(String(20), nullable=False, default="Open")  # Open | Fixed | Verified
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    request = relationship("ServiceRequest", back_populates="findings")


class Attachment(Base):
    __tablename__ = "attachments"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    file_name = Column(String(255), nullable=False)
    mime_type = Column(String(120), nullable=True)
    sha256_hash = Column(String(64), nullable=False)
    content_data = Column(Text, nullable=False)
    scan_status = Column(String(32), nullable=False, default="Pending")
    scan_report = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    request = relationship("ServiceRequest", back_populates="attachments")


class CaseMessage(Base):
    __tablename__ = "case_messages"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    message_type = Column(String(16), nullable=False, default="text")  # text | image
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    request = relationship("ServiceRequest", back_populates="messages")
    sender = relationship("User")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_name = Column(String(120), nullable=True)
    action = Column(String(500), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)

    request = relationship("ServiceRequest", back_populates="activity_logs")


class AwarenessProgress(Base):
    __tablename__ = "awareness_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    session_key = Column(String(80), nullable=True, index=True)
    module_id = Column(String(60), nullable=False)
    selected_option = Column(Integer, nullable=False)
    is_correct = Column(Boolean, nullable=False, default=False)
    completed_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _upgrade_legacy_users_table() -> None:
    """Safely add redesigned columns on existing SQLite/PostgreSQL databases and migrate legacy fields."""
    inspector = inspect(engine)
    if not inspector.has_table("users"):
        return

    existing_cols = {c["name"] for c in inspector.get_columns("users")}
    additions = [
        ("specialty", "VARCHAR(140)"),
        ("title", "VARCHAR(120)"),
        ("bio", "TEXT"),
        ("avatar_url", "TEXT"),
        ("is_approved", "BOOLEAN NOT NULL DEFAULT TRUE"),
        ("created_at", "TIMESTAMP"),
    ]

    with engine.connect() as conn:
        for col, col_type in additions:
            if col not in existing_cols:
                try:
                    conn.execute(text(f"ALTER TABLE users ADD COLUMN {col} {col_type}"))
                    conn.commit()
                except Exception as exc:
                    print(f"Column add skipped ({col}): {exc}")
                    conn.rollback()

        # Copy legacy values into new columns if upgrading an older database
        copy_updates = []
        if "expertise" in existing_cols:
            copy_updates.append("UPDATE users SET specialty = COALESCE(specialty, expertise)")
        if "team_title" in existing_cols:
            copy_updates.append("UPDATE users SET title = COALESCE(title, team_title)")
        if "background" in existing_cols:
            copy_updates.append("UPDATE users SET bio = COALESCE(bio, background)")
        if "profile_picture" in existing_cols:
            copy_updates.append("UPDATE users SET avatar_url = COALESCE(avatar_url, profile_picture)")
        if "is_verified" in existing_cols:
            copy_updates.append("UPDATE users SET is_approved = is_verified WHERE is_verified IS NOT NULL")

        copy_updates.extend(
            [
                "UPDATE users SET role = 'Specialist' WHERE role = 'Expert'",
                "UPDATE users SET role = 'Client' WHERE role IN ('Victim', 'Intern')",
                "UPDATE users SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL",
            ]
        )

        for stmt in copy_updates:
            try:
                conn.execute(text(stmt))
                conn.commit()
            except Exception:
                conn.rollback()


def init_database() -> None:
    """Create all normalized tables cleanly and ensure the primary Team Lead exists."""
    from app.core.security import hash_password

    Base.metadata.create_all(bind=engine)
    _upgrade_legacy_users_table()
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
                    specialty="Security Architecture & Incident Coordination",
                    title="Team Lead",
                    bio="Leads the Breachwyre security team, manages member approvals, and coordinates service requests.",
                    is_approved=True,
                )
            )
            db.commit()
    except Exception as exc:
        print(f"Database init warning: {exc}")
        db.rollback()
    finally:
        db.close()
