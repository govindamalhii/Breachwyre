"""Shared pytest fixtures using an isolated temporary SQLite database and evidence object store."""

import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


@pytest.fixture()
def client_env(tmp_path, monkeypatch):
    """Provide an isolated FastAPI TestClient, DB session factory, and evidence directory per test."""
    db_file = tmp_path / "test_breachwyre.db"
    evidence_dir = tmp_path / "evidence_objects"
    upload_dir = tmp_path / "uploads"
    evidence_dir.mkdir(parents=True, exist_ok=True)
    upload_dir.mkdir(parents=True, exist_ok=True)

    monkeypatch.setenv("DATABASE_URL", f"sqlite:///{db_file.as_posix()}")
    monkeypatch.setenv("EVIDENCE_STORAGE_DIR", str(evidence_dir))
    monkeypatch.setenv("UPLOAD_DIR", str(upload_dir))
    monkeypatch.setenv("JWT_SECRET_KEY", "test_only_jwt_secret_key_for_pytest_2026")
    monkeypatch.setenv("VT_API_KEY", "")
    monkeypatch.setenv("RATE_LIMIT_ENABLED", "true")
    monkeypatch.setenv("RATE_LIMIT_API_MAX", "120")
    monkeypatch.setenv("RATE_LIMIT_AUTH_MAX", "30")

    import app.core.config as cfg

    # Rebind engine/session to isolated tmp SQLite DB
    from sqlalchemy import create_engine, event
    from sqlalchemy.orm import sessionmaker

    test_engine = create_engine(
        f"sqlite:///{db_file.as_posix()}",
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(test_engine, "connect")
    def _pragmas(dbapi_conn, _rec):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

    monkeypatch.setattr(cfg, "engine", test_engine)
    monkeypatch.setattr(cfg, "SessionLocal", TestSessionLocal)
    monkeypatch.setattr(cfg, "EVIDENCE_STORAGE_DIR", str(evidence_dir))
    monkeypatch.setattr(cfg, "UPLOAD_DIR", str(upload_dir))
    monkeypatch.setattr(cfg, "SECRET_KEY", "test_only_jwt_secret_key_for_pytest_2026")

    import app.models.database as db_mod
    import app.routers.chat as chat_mod
    import app.services.triage as triage_mod

    monkeypatch.setattr(db_mod, "engine", test_engine)
    monkeypatch.setattr(db_mod, "SessionLocal", TestSessionLocal)
    monkeypatch.setattr(chat_mod, "SessionLocal", TestSessionLocal)
    monkeypatch.setattr(triage_mod, "SessionLocal", TestSessionLocal)

    from app.core.rate_limit import rate_limiter
    from app.services.threat_intel import reset_memory_cache

    rate_limiter.reset()
    reset_memory_cache()
    db_mod.init_database(test_engine)

    from app.main import create_app

    app = create_app()
    with TestClient(app) as client:
        yield {
            "client": client,
            "app": app,
            "SessionLocal": TestSessionLocal,
            "engine": test_engine,
            "evidence_dir": evidence_dir,
            "rate_limiter": rate_limiter,
        }
