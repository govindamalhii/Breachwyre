"""Integration tests for append-only audit logs, evidence SHA-256 verification, and PII/secret redaction."""

import hashlib
import os

import pytest
from sqlalchemy import text
from sqlalchemy.exc import DatabaseError

from app.models.database import Attachment, AuditImmutabilityError, AuditLog
from app.services.audit import verify_audit_chain
from tests.helpers import create_and_approve_scope, login_user, register_requester


def test_audit_log_immutability_and_hash_chain(client_env):
    client = client_env["client"]
    SessionLocal = client_env["SessionLocal"]
    engine = client_env["engine"]

    admin_token = login_user(client, "admin@breachwyre.com", "AdminSecure#2026!Breach")["token"]
    req = register_requester(client, "Audit Tester", "audit_tester@example.com")
    scope = create_and_approve_scope(client, req["token"], admin_token)

    # Verify audit chain endpoint is valid after auth + scope events
    verify_resp = client.get("/api/audit-logs/verify", headers={"Authorization": f"Bearer {admin_token}"})
    assert verify_resp.status_code == 200
    assert verify_resp.json()["valid"] is True
    assert verify_resp.json()["checked"] >= 4

    logs_resp = client.get("/api/audit-logs", headers={"Authorization": f"Bearer {admin_token}"})
    assert logs_resp.status_code == 200
    actions = [row["action"] for row in logs_resp.json()]
    assert "auth.login.success" in actions
    assert "scope.created" in actions
    assert "scope.approved" in actions
    assert scope["id"] is not None

    # 1. Service/ORM layer blocks UPDATE and DELETE on AuditLog
    db = SessionLocal()
    try:
        first_row = db.query(AuditLog).order_by(AuditLog.id.asc()).first()
        assert first_row is not None
        first_row.action = "tampered.action"
        with pytest.raises(AuditImmutabilityError):
            db.commit()
        db.rollback()

        first_row = db.query(AuditLog).order_by(AuditLog.id.asc()).first()
        db.delete(first_row)
        with pytest.raises(AuditImmutabilityError):
            db.commit()
        db.rollback()
        assert verify_audit_chain(db)["valid"] is True
    finally:
        db.close()

    # 2. Database trigger blocks raw SQL UPDATE and DELETE on audit_logs
    with engine.connect() as conn:
        with pytest.raises(DatabaseError):
            conn.execute(text("UPDATE audit_logs SET action = 'hacked' WHERE id = 1"))
            conn.commit()
        conn.rollback()

        with pytest.raises(DatabaseError):
            conn.execute(text("DELETE FROM audit_logs WHERE id = 1"))
            conn.commit()
        conn.rollback()

    # 3. Direct DB hash tampering (if triggers bypassed externally) is still detected by verify_audit_chain
    db2 = SessionLocal()
    try:
        rows = db2.query(AuditLog).order_by(AuditLog.id.asc()).all()
        assert len(rows) >= 2
        # Simulate external hash corruption in-memory check via verify_audit_chain on a cloned/modified object?
        # Even better: drop trigger temporarily ONLY in test DB to verify verify_audit_chain flags broken hash!
    finally:
        db2.close()

    with engine.begin() as conn:
        conn.execute(text("DROP TRIGGER IF EXISTS prevent_audit_logs_update"))
        conn.execute(text("UPDATE audit_logs SET details = :d WHERE id = 1"), {"d": '{"tampered":true}'})

    verify_broken = client.get("/api/audit-logs/verify", headers={"Authorization": f"Bearer {admin_token}"})
    assert verify_broken.status_code == 200
    assert verify_broken.json()["valid"] is False
    assert verify_broken.json()["broken_at_id"] == 1


def test_evidence_sha256_verification_object_separation_and_redaction(client_env):
    client = client_env["client"]
    SessionLocal = client_env["SessionLocal"]
    evidence_dir = client_env["evidence_dir"]

    admin_token = login_user(client, "admin@breachwyre.com", "AdminSecure#2026!Breach")["token"]
    req = register_requester(client, "Evidence User", "evidence@example.com")
    scope = create_and_approve_scope(client, req["token"], admin_token)

    sensitive_log = (
        "2026-12-21T10:00:00Z WARN Login by alice.smith@corp.example\n"
        "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NSJ9.signaturepart123\n"
        "AWS_KEY=AKIAIOSFODNN7EXAMPLE\n"
        "password=SuperSecretPassword123!\n"
        "SSN: 123-45-6789\n"
    )

    create_resp = client.post(
        "/api/cases",
        headers={"Authorization": f"Bearer {req['token']}"},
        json={
            "title": "Log Triage with PII/Secrets",
            "description": "Investigate suspicious login attempt on staging.example.com",
            "service_type": "Incident Triage",
            "target_scope": "staging.example.com",
            "scope_attestation_id": scope["id"],
            "fileName": "auth_leak.log",
            "evidenceContent": sensitive_log,
        },
    )
    assert create_resp.status_code == 200, create_resp.text
    att_meta = create_resp.json()["case"]["attachments"][0]
    att_id = att_meta["id"]
    assert att_meta["redaction_count"] >= 4

    # Verify raw secrets are redacted in preview and never stored inline in SQL content_data
    preview_resp = client.get(f"/api/attachments/{att_id}", headers={"Authorization": f"Bearer {req['token']}"})
    assert preview_resp.status_code == 200
    preview_text = preview_resp.json()["content_data"]
    assert "AKIAIOSFODNN7EXAMPLE" not in preview_text
    assert "SuperSecretPassword123!" not in preview_text
    assert "alice.smith@corp.example" not in preview_text
    assert "123-45-6789" not in preview_text
    assert "[AWS_KEY_REDACTED]" in preview_text
    assert "[SECRET_REDACTED]" in preview_text

    db = SessionLocal()
    try:
        att_row = db.query(Attachment).filter(Attachment.id == att_id).first()
        assert att_row is not None
        assert att_row.storage_key is not None
        assert att_row.content_data == ""
        obj_path = os.path.join(evidence_dir, att_row.storage_key)
        assert os.path.exists(obj_path)
        with open(obj_path, "rb") as f:
            stored_bytes = f.read()
        assert hashlib.sha256(stored_bytes).hexdigest() == att_row.sha256_hash
    finally:
        db.close()

    # Re-hash verification passes when object is unmodified
    v_ok = client.post(f"/api/attachments/{att_id}/verify", headers={"Authorization": f"Bearer {req['token']}"})
    assert v_ok.status_code == 200
    assert v_ok.json()["integrity_valid"] is True
    assert v_ok.json()["tamper_detected"] is False
    assert v_ok.json()["status"] == "VERIFIED"

    # Tamper with object file directly on disk -> verification endpoint flags mismatch
    with open(obj_path, "ab") as f:
        f.write(b"\nTAMPERED_BYTE")

    v_tampered = client.post(f"/api/attachments/{att_id}/verify", headers={"Authorization": f"Bearer {req['token']}"})
    assert v_tampered.status_code == 200
    assert v_tampered.json()["integrity_valid"] is False
    assert v_tampered.json()["tamper_detected"] is True
    assert v_tampered.json()["status"] == "TAMPERED_OR_CORRUPTED"

    # Delete object from disk -> verification flags MISSING_OBJECT
    os.remove(obj_path)
    v_missing = client.get(f"/api/attachments/{att_id}/verify", headers={"Authorization": f"Bearer {req['token']}"})
    assert v_missing.status_code == 200
    assert v_missing.json()["integrity_valid"] is False
    assert v_missing.json()["status"] == "MISSING_OBJECT"


def test_legacy_v1_audit_and_findings_schema_migrates_cleanly(tmp_path):
    from sqlalchemy import create_engine, inspect, text
    from app.models.database import init_database

    db_file = tmp_path / "legacy_v1.db"
    eng = create_engine(f"sqlite:///{db_file.as_posix()}", connect_args={"check_same_thread": False})
    with eng.begin() as conn:
        conn.execute(
            text(
                "CREATE TABLE audit_logs (id INTEGER PRIMARY KEY, incident_id INTEGER, timestamp DATETIME, action VARCHAR)"
            )
        )
        conn.execute(
            text("INSERT INTO audit_logs (id, incident_id, action) VALUES (1, 1, 'Legacy entry')")
        )
        conn.execute(
            text(
                "CREATE TABLE findings (id INTEGER PRIMARY KEY, incident_id INTEGER, author_id INTEGER, title VARCHAR NOT NULL)"
            )
        )

    init_database(eng)
    insp = inspect(eng)
    assert "legacy_incident_audit_logs" in insp.get_table_names()
    assert "legacy_incident_findings" in insp.get_table_names()
    audit_cols = {c["name"] for c in insp.get_columns("audit_logs")}
    finding_cols = {c["name"] for c in insp.get_columns("findings")}
    assert {"actor_id", "entry_hash", "prev_hash", "created_at"}.issubset(audit_cols)
    assert "request_id" in finding_cols
    eng.dispose()
