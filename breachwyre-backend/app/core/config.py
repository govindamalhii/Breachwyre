"""Core application configuration, database engine, and environment settings."""

import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

APP_TITLE = "Breachwyre Security Platform API"
APP_VERSION = "2.2.0-fyp"

SECRET_KEY = os.getenv("JWT_SECRET_KEY", "breachwyre_dev_secret_change_in_prod")
if SECRET_KEY in ("fallback_secret_if_env_missing", "breachwyre_dev_secret_change_in_prod"):
    print("INFO: Using development JWT_SECRET_KEY. Set JWT_SECRET_KEY in .env for production.")

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = int(os.getenv("ACCESS_TOKEN_EXPIRE_HOURS", "24"))

# Legacy public upload dir (avatars only) vs isolated evidence object storage.
UPLOAD_DIR = os.getenv("UPLOAD_DIR", "secure_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

EVIDENCE_STORAGE_DIR = os.getenv("EVIDENCE_STORAGE_DIR", "evidence_objects")
os.makedirs(EVIDENCE_STORAGE_DIR, exist_ok=True)

VT_API_KEY = os.getenv("VT_API_KEY", "")

# Rate limiting defaults (tunable via environment variables)
RATE_LIMIT_ENABLED = os.getenv("RATE_LIMIT_ENABLED", "true").lower() in ("1", "true", "yes")
RATE_LIMIT_WINDOW_SEC = int(os.getenv("RATE_LIMIT_WINDOW_SEC", "60"))
RATE_LIMIT_AUTH_MAX = int(os.getenv("RATE_LIMIT_AUTH_MAX", "20"))
RATE_LIMIT_API_MAX = int(os.getenv("RATE_LIMIT_API_MAX", "120"))

# WebSocket limits
MAX_WS_FRAME_BYTES = int(os.getenv("MAX_WS_FRAME_BYTES", str(2 * 1024 * 1024)))
MAX_WS_TEXT_CHARS = int(os.getenv("MAX_WS_TEXT_CHARS", "8192"))

# Threat intelligence feed configuration
CISA_KEV_URL = os.getenv(
    "CISA_KEV_URL",
    "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
)
CISA_KEV_CACHE_TTL_SEC = int(os.getenv("CISA_KEV_CACHE_TTL_SEC", "3600"))

SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./breachwyre.db")
IS_SQLITE = SQLALCHEMY_DATABASE_URL.startswith("sqlite")

if IS_SQLITE:
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_conn, _conn_record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.close()
else:
    if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql+psycopg2://", 1)
    elif SQLALCHEMY_DATABASE_URL.startswith("postgresql://") and not SQLALCHEMY_DATABASE_URL.startswith("postgresql+"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgresql://", "postgresql+psycopg2://", 1)
    engine = create_engine(
        SQLALCHEMY_DATABASE_URL,
        pool_pre_ping=True,
        pool_recycle=300,
        max_overflow=10,
    )

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

DEFAULT_ORIGINS = [
    "https://breachwyre.com",
    "https://www.breachwyre.com",
    "https://breachwyre-wddv.vercel.app",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
    "capacitor://localhost",
    "http://localhost",
    "https://localhost",
]

extra_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
ALLOWED_ORIGINS = list(dict.fromkeys(DEFAULT_ORIGINS + extra_origins))
