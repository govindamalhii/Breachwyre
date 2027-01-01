"""Normalized SQLAlchemy ORM models, append-only audit triggers, and idempotent migrations."""

import os
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    event,
    inspect,
    text,
)
from sqlalchemy.orm import Session, relationship, sessionmaker

from app.core.config import Base, IS_SQLITE, SessionLocal, engine


def utc_now() -> datetime:
    """Return timezone-naive UTC datetime for consistent SQLite/PostgreSQL storage."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


class AuditImmutabilityError(PermissionError):
    """Raised whenever code attempts to UPDATE or DELETE an append-only audit_logs record."""


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False, index=True)
    email = Column(String(180), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(24), nullable=False, default="requester", index=True)  # admin | responder | requester | auditor
    specialty = Column(String(140), nullable=True)
    title = Column(String(120), nullable=True)
    bio = Column(Text, nullable=True)
    avatar_url = Column(Text, nullable=True)
    is_approved = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=utc_now)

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
    scope_attestations = relationship(
        "ScopeAttestation",
        foreign_keys="ScopeAttestation.owner_user_id",
        back_populates="owner",
        cascade="all, delete-orphan",
    )


class ScopeAttestation(Base):
    __tablename__ = "scope_attestations"

    id = Column(Integer, primary_key=True, index=True)
    owner_user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    target_identifier = Column(String(255), nullable=False)
    allowed_domains = Column(Text, nullable=False, default="[]")  # JSON array of domain/host patterns
    allowed_ips = Column(Text, nullable=False, default="[]")  # JSON array of IPv4/CIDR strings
    ownership_proof_note = Column(Text, nullable=False)
    attested_by_requester = Column(Boolean, nullable=False, default=False)
    expires_at = Column(DateTime, nullable=False, index=True)
    operator_approved = Column(Boolean, nullable=False, default=False, index=True)
    approved_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    revoked = Column(Boolean, nullable=False, default=False, index=True)
    created_at = Column(DateTime, nullable=False, default=utc_now)

    owner = relationship("User", foreign_keys=[owner_user_id], back_populates="scope_attestations")
    approved_by = relationship("User", foreign_keys=[approved_by_id])


class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    specialist_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    scope_attestation_id = Column(Integer, ForeignKey("scope_attestations.id", ondelete="SET NULL"), nullable=True, index=True)
    title = Column(String(180), nullable=False)
    service_type = Column(String(80), nullable=False, default="Incident Triage")
    target_scope = Column(String(255), nullable=True)
    category = Column(String(80), nullable=False, default="General Security")
    severity = Column(Integer, nullable=False, default=5)
    status = Column(String(32), nullable=False, default="Submitted", index=True)
    description = Column(Text, nullable=False)
    triage_note = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utc_now)
    updated_at = Column(DateTime, nullable=False, default=utc_now, onupdate=utc_now)

    client = relationship("User", foreign_keys=[client_id], back_populates="submitted_requests")
    specialist = relationship("User", foreign_keys=[specialist_id], back_populates="assigned_requests")
    scope_attestation = relationship("ScopeAttestation")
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
        order_by="asc(CaseMessage.seq), asc(CaseMessage.id)",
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
    created_at = Column(DateTime, nullable=False, default=utc_now)

    request = relationship("ServiceRequest", back_populates="findings")


class Attachment(Base):
    """Evidence metadata record stored in SQL DB, separate from object storage bytes."""

    __tablename__ = "attachments"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by_id = Column(Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    file_name = Column(String(255), nullable=False)
    mime_type = Column(String(120), nullable=True)
    byte_size = Column(Integer, nullable=False, default=0)
    sha256_hash = Column(String(64), nullable=False)
    storage_key = Column(String(255), nullable=True)
    redaction_count = Column(Integer, nullable=False, default=0)
    redaction_summary = Column(Text, nullable=True)
    content_data = Column(Text, nullable=True)  # Legacy fallback only; new artifacts use object storage
    scan_status = Column(String(32), nullable=False, default="Pending")
    scan_report = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=utc_now)

    request = relationship("ServiceRequest", back_populates="attachments")


class CaseMessage(Base):
    __tablename__ = "case_messages"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    seq = Column(Integer, nullable=False, default=0, index=True)
    message_type = Column(String(16), nullable=False, default="text")  # text | image
    content = Column(Text, nullable=False)
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=utc_now)

    request = relationship("ServiceRequest", back_populates="messages")
    sender = relationship("User")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    request_id = Column(Integer, ForeignKey("service_requests.id", ondelete="CASCADE"), nullable=False, index=True)
    actor_name = Column(String(120), nullable=True)
    action = Column(String(500), nullable=False)
    created_at = Column(DateTime, nullable=False, default=utc_now)

    request = relationship("ServiceRequest", back_populates="activity_logs")


class AuditLog(Base):
    """Append-only security audit log protected by ORM listeners, DB triggers, and SHA-256 chaining."""

    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    actor_id = Column(Integer, nullable=True, index=True)
    actor_role = Column(String(32), nullable=True)
    actor_email = Column(String(180), nullable=True)
    action = Column(String(120), nullable=False, index=True)
    resource_type = Column(String(64), nullable=False, index=True)
    resource_id = Column(String(64), nullable=True, index=True)
    ip_address = Column(String(64), nullable=True)
    user_agent = Column(String(255), nullable=True)
    details = Column(Text, nullable=True)
    prev_hash = Column(String(64), nullable=False, default="0" * 64)
    entry_hash = Column(String(64), nullable=False)
    created_at = Column(DateTime, nullable=False, default=utc_now, index=True)


class ThreatAdvisory(Base):
    __tablename__ = "threat_advisories"

    id = Column(Integer, primary_key=True, index=True)
    cve_id = Column(String(32), unique=True, nullable=False, index=True)
    vendor_project = Column(String(160), nullable=True)
    product = Column(String(160), nullable=True)
    vulnerability_name = Column(String(300), nullable=False)
    date_added = Column(String(20), nullable=False, index=True)
    due_date = Column(String(20), nullable=True)
    short_description = Column(Text, nullable=True)
    required_action = Column(Text, nullable=True)
    impact = Column(String(32), nullable=False, default="Elevated")
    plain_advice = Column(Text, nullable=False)
    updated_at = Column(DateTime, nullable=False, default=utc_now, onupdate=utc_now)


class ThreatFeedState(Base):
    __tablename__ = "threat_feed_state"

    id = Column(Integer, primary_key=True, index=True)
    feed_name = Column(String(64), unique=True, nullable=False)
    catalog_version = Column(String(64), nullable=True)
    last_success_at = Column(DateTime, nullable=True)
    last_attempt_at = Column(DateTime, nullable=True)
    last_error = Column(Text, nullable=True)
    item_count = Column(Integer, nullable=False, default=0)


class AwarenessProgress(Base):
    __tablename__ = "awareness_progress"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    session_key = Column(String(80), nullable=True, index=True)
    module_id = Column(String(60), nullable=False)
    selected_option = Column(Integer, nullable=False)
    is_correct = Column(Boolean, nullable=False, default=False)
    completed_at = Column(DateTime, nullable=False, default=utc_now)


class ContactMessage(Base):
    __tablename__ = "contact_messages"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(120), nullable=False)
    email = Column(String(180), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, default=utc_now)


@event.listens_for(Session, "before_flush")
def _enforce_audit_log_immutability(session: Session, _flush_context, _instances) -> None:
    """Service/ORM-layer guard preventing UPDATE or DELETE of AuditLog rows."""
    for obj in session.dirty:
        if isinstance(obj, AuditLog):
            raise AuditImmutabilityError("audit_logs is append-only: UPDATE is prohibited.")
    for obj in session.deleted:
        if isinstance(obj, AuditLog):
            raise AuditImmutabilityError("audit_logs is append-only: DELETE is prohibited.")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _install_audit_triggers(target_engine=None) -> None:
    """Install database-level BEFORE UPDATE/DELETE triggers on audit_logs (SQLite & PostgreSQL)."""
    eng = target_engine or engine
    dialect = eng.dialect.name
    with eng.begin() as conn:
        if dialect == "sqlite":
            conn.execute(
                text(
                    """
                    CREATE TRIGGER IF NOT EXISTS prevent_audit_logs_update
                    BEFORE UPDATE ON audit_logs
                    BEGIN
                        SELECT RAISE(ABORT, 'audit_logs is append-only: UPDATE is prohibited');
                    END;
                    """
                )
            )
            conn.execute(
                text(
                    """
                    CREATE TRIGGER IF NOT EXISTS prevent_audit_logs_delete
                    BEFORE DELETE ON audit_logs
                    BEGIN
                        SELECT RAISE(ABORT, 'audit_logs is append-only: DELETE is prohibited');
                    END;
                    """
                )
            )
        elif dialect == "postgresql":
            conn.execute(
                text(
                    """
                    CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
                    RETURNS TRIGGER AS $$
                    BEGIN
                        RAISE EXCEPTION 'audit_logs is append-only: % is prohibited', TG_OP;
                    END;
                    $$ LANGUAGE plpgsql;
                    """
                )
            )
            conn.execute(text("DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs;"))
            conn.execute(
                text(
                    """
                    CREATE TRIGGER trg_audit_logs_immutable
                    BEFORE UPDATE OR DELETE ON audit_logs
                    FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
                    """
                )
            )


def _migrate_incompatible_v1_tables(target_engine=None) -> None:
    """Preserve and move aside legacy v1 tables whose schemas predate v2/FYP models."""
    eng = target_engine or engine
    inspector = inspect(eng)
    dialect = eng.dialect.name

    with eng.begin() as conn:
        if inspector.has_table("audit_logs"):
            audit_cols = {c["name"] for c in inspector.get_columns("audit_logs")}
            if "entry_hash" not in audit_cols or "actor_id" not in audit_cols:
                audit_indexes = [idx["name"] for idx in inspector.get_indexes("audit_logs") if idx.get("name")]
                if dialect == "postgresql":
                    conn.execute(text("DROP TRIGGER IF EXISTS trg_audit_logs_immutable ON audit_logs"))
                else:
                    conn.execute(text("DROP TRIGGER IF EXISTS prevent_audit_logs_update"))
                    conn.execute(text("DROP TRIGGER IF EXISTS prevent_audit_logs_delete"))
                if not inspector.has_table("legacy_incident_audit_logs"):
                    conn.execute(text("ALTER TABLE audit_logs RENAME TO legacy_incident_audit_logs"))
                else:
                    conn.execute(text("DROP TABLE audit_logs"))
                for idx_name in audit_indexes:
                    if dialect == "postgresql":
                        conn.execute(text(f'ALTER INDEX IF EXISTS "{idx_name}" RENAME TO "legacy_{idx_name}"'))
                    else:
                        conn.execute(text(f'DROP INDEX IF EXISTS "{idx_name}"'))

        for legacy_tbl in ("legacy_incident_audit_logs", "legacy_incident_findings"):
            if inspector.has_table(legacy_tbl):
                for idx in inspector.get_indexes(legacy_tbl):
                    idx_name = idx.get("name")
                    if idx_name and not idx_name.startswith("legacy_"):
                        if dialect == "postgresql":
                            conn.execute(text(f'ALTER INDEX IF EXISTS "{idx_name}" RENAME TO "legacy_{idx_name}"'))
                        else:
                            conn.execute(text(f'DROP INDEX IF EXISTS "{idx_name}"'))

        if inspector.has_table("findings"):
            finding_cols = {c["name"] for c in inspector.get_columns("findings")}
            if "request_id" not in finding_cols:
                finding_indexes = [idx["name"] for idx in inspector.get_indexes("findings") if idx.get("name")]
                if not inspector.has_table("legacy_incident_findings"):
                    conn.execute(text("ALTER TABLE findings RENAME TO legacy_incident_findings"))
                else:
                    conn.execute(text("DROP TABLE findings"))
                for idx_name in finding_indexes:
                    if dialect == "postgresql":
                        conn.execute(text(f'ALTER INDEX IF EXISTS "{idx_name}" RENAME TO "legacy_{idx_name}"'))
                    else:
                        conn.execute(text(f'DROP INDEX IF EXISTS "{idx_name}"'))


def _add_missing_columns(conn, inspector, table_name: str, additions: list[tuple[str, str]]) -> set[str]:
    if not inspector.has_table(table_name):
        return set()
    existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
    for col, col_type in additions:
        if col not in existing_cols:
            try:
                conn.execute(text(f"ALTER TABLE {table_name} ADD COLUMN {col} {col_type}"))
                conn.commit()
                existing_cols.add(col)
            except Exception as exc:
                print(f"Column add skipped ({table_name}.{col}): {exc}")
                conn.rollback()
    return existing_cols


def _upgrade_legacy_tables(target_engine=None) -> None:
    """Safely add hardened columns on existing SQLite/PostgreSQL databases and normalize roles."""
    eng = target_engine or engine
    inspector = inspect(eng)

    with eng.connect() as conn:
        user_cols = _add_missing_columns(
            conn,
            inspector,
            "users",
            [
                ("specialty", "VARCHAR(140)"),
                ("title", "VARCHAR(120)"),
                ("bio", "TEXT"),
                ("avatar_url", "TEXT"),
                ("is_approved", "BOOLEAN NOT NULL DEFAULT TRUE"),
                ("created_at", "TIMESTAMP"),
            ],
        )

        _add_missing_columns(
            conn,
            inspector,
            "service_requests",
            [("scope_attestation_id", "INTEGER")],
        )

        _add_missing_columns(
            conn,
            inspector,
            "attachments",
            [
                ("uploaded_by_id", "INTEGER"),
                ("byte_size", "INTEGER NOT NULL DEFAULT 0"),
                ("storage_key", "VARCHAR(255)"),
                ("redaction_count", "INTEGER NOT NULL DEFAULT 0"),
                ("redaction_summary", "TEXT"),
            ],
        )

        _add_missing_columns(
            conn,
            inspector,
            "case_messages",
            [("seq", "INTEGER NOT NULL DEFAULT 0")],
        )

        copy_updates = []
        if user_cols:
            if "expertise" in user_cols:
                copy_updates.append("UPDATE users SET specialty = COALESCE(specialty, expertise)")
            if "team_title" in user_cols:
                copy_updates.append("UPDATE users SET title = COALESCE(title, team_title)")
            if "background" in user_cols:
                copy_updates.append("UPDATE users SET bio = COALESCE(bio, background)")
            if "profile_picture" in user_cols:
                copy_updates.append("UPDATE users SET avatar_url = COALESCE(avatar_url, profile_picture)")
            if "is_verified" in user_cols:
                copy_updates.append("UPDATE users SET is_approved = is_verified WHERE is_verified IS NOT NULL")

            copy_updates.extend(
                [
                    "UPDATE users SET role = 'admin' WHERE LOWER(role) IN ('admin', 'team lead')",
                    "UPDATE users SET role = 'responder' WHERE LOWER(role) IN ('specialist', 'expert', 'responder')",
                    "UPDATE users SET role = 'requester' WHERE LOWER(role) IN ('client', 'victim', 'intern', 'requester')",
                    "UPDATE users SET role = 'auditor' WHERE LOWER(role) = 'auditor'",
                    "UPDATE users SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL",
                ]
            )

        for stmt in copy_updates:
            try:
                conn.execute(text(stmt))
                conn.commit()
            except Exception:
                conn.rollback()

        # Ensure PostgreSQL attachments.content_data allows NULL/empty string when using object storage
        if eng.dialect.name == "postgresql" and inspector.has_table("attachments"):
            try:
                conn.execute(text("ALTER TABLE attachments ALTER COLUMN content_data DROP NOT NULL"))
                conn.commit()
            except Exception:
                conn.rollback()

        if eng.dialect.name == "postgresql":
            for tbl in (
                "users",
                "scope_attestations",
                "service_requests",
                "findings",
                "attachments",
                "case_messages",
                "activity_logs",
                "audit_logs",
            ):
                if inspector.has_table(tbl):
                    try:
                        conn.execute(
                            text(
                                f"SELECT setval(pg_get_serial_sequence('{tbl}', 'id'), "
                                f"COALESCE((SELECT MAX(id) FROM {tbl}), 1), "
                                f"(SELECT COUNT(*) > 0 FROM {tbl}))"
                            )
                        )
                        conn.commit()
                    except Exception:
                        conn.rollback()

        # Backfill sequential IDs per case_id for any legacy messages with seq=0
        try:
            rows = conn.execute(
                text("SELECT id, request_id, seq FROM case_messages ORDER BY request_id ASC, created_at ASC, id ASC")
            ).fetchall()
            per_case_max: dict[int, int] = {}
            for msg_id, req_id, seq_val in rows:
                if seq_val and seq_val > 0:
                    per_case_max[req_id] = max(per_case_max.get(req_id, 0), seq_val)
            for msg_id, req_id, seq_val in rows:
                if not seq_val or seq_val <= 0:
                    nxt = per_case_max.get(req_id, 0) + 1
                    per_case_max[req_id] = nxt
                    conn.execute(text("UPDATE case_messages SET seq = :s WHERE id = :id"), {"s": nxt, "id": msg_id})
            conn.commit()
        except Exception:
            conn.rollback()


def init_database(target_engine=None) -> None:
    """Create all normalized tables, install audit triggers, and seed primary Admin."""
    from app.core.security import hash_password

    eng = target_engine or engine
    _migrate_incompatible_v1_tables(eng)
    Base.metadata.create_all(bind=eng)
    _upgrade_legacy_tables(eng)
    _install_audit_triggers(eng)

    SessionCls = SessionLocal if target_engine is None else sessionmaker(autocommit=False, autoflush=False, bind=eng)
    db = SessionCls()
    try:
        admin_pwd = os.getenv("ADMIN_INIT_PWD", "AdminSecure#2026!Breach")
        lead = db.query(User).filter(User.email == "admin@breachwyre.com").first()
        if not lead:
            db.add(
                User(
                    name="Govinda Malhi",
                    email="admin@breachwyre.com",
                    password_hash=hash_password(admin_pwd),
                    role="admin",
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
