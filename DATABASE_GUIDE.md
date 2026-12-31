# BreachWyre — Database Setup, Schema & Modification Guide

This guide documents how the database is configured in `breachwyre-backend/`, how to switch between local SQLite and PostgreSQL, and how to modify or extend tables safely.

---

## 1. How the Database Is Currently Configured

All database settings live in two files:
- **Engine & Environment URL:** [config.py](file:///C:/Users/PMYLS/OneDrive/Desktop/Breachwyre/breachwyre-backend/app/core/config.py)
- **ORM Models, Triggers & Startup Init:** [database.py](file:///C:/Users/PMYLS/OneDrive/Desktop/Breachwyre/breachwyre-backend/app/models/database.py)

### Default Mode (Local SQLite)
- `SQLALCHEMY_DATABASE_URL` defaults to `sqlite:///./breachwyre.db` when `DATABASE_URL` is not set in `breachwyre-backend/.env`.
- On startup (`lifespan` in [main.py](file:///C:/Users/PMYLS/OneDrive/Desktop/Breachwyre/breachwyre-backend/app/main.py)), `init_database()` automatically runs:
  1. `Base.metadata.create_all(bind=engine)` — creates any missing tables.
  2. `_upgrade_legacy_tables(engine)` — idempotently adds new columns and normalizes legacy role strings (`Client` → `requester`, `Specialist` → `responder`, `Admin` → `admin`).
  3. `_install_audit_triggers(engine)` — installs database-level `BEFORE UPDATE` and `BEFORE DELETE` triggers on `audit_logs` (for both SQLite and PostgreSQL).
  4. Seeds the initial admin user (`admin@breachwyre.com`) if not already present (override password via `ADMIN_INIT_PWD` in `.env`).

### Production Mode (PostgreSQL: Neon, Supabase, or Railway)
In `breachwyre-backend/.env` (or your hosting environment variables), set:
```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require"
```
`app/core/config.py` automatically normalizes `postgres://` / `postgresql://` to `postgresql+psycopg2://` and enables `pool_pre_ping=True`, `pool_recycle=300`, and `max_overflow=10`.

---

## 2. Current Database Tables (`app/models/database.py`)

| Table | Purpose | Key Columns |
|-------|---------|-------------|
| `users` | Accounts & RBAC roles | `id`, `name`, `email`, `password_hash`, `role` (`admin`/`responder`/`requester`/`auditor`), `is_approved` |
| `scope_attestations` | Target authorization records | `owner_user_id`, `allowed_domains`, `allowed_ips`, `expires_at`, `operator_approved`, `revoked` |
| `service_requests` | Pentest & triage cases | `client_id`, `specialist_id`, `scope_attestation_id`, `target_scope`, `severity`, `status` |
| `findings` | Logged vulnerabilities | `request_id`, `author_id`, `severity`, `description`, `recommendation`, `status` |
| `attachments` | Evidence metadata (bytes live in `EVIDENCE_STORAGE_DIR`) | `request_id`, `sha256_hash`, `storage_key`, `byte_size`, `redaction_count`, `scan_status` |
| `case_messages` | War Room chat with backfill index | `request_id`, `sender_id`, `seq`, `message_type`, `content`, `is_read` |
| `activity_logs` | Per-case timeline entries | `request_id`, `actor_name`, `action`, `created_at` |
| `audit_logs` | **Append-only** SHA-256 hash-chained security log | `actor_id`, `actor_role`, `action`, `resource_type`, `ip_address`, `prev_hash`, `entry_hash` |
| `threat_advisories` | Cached CISA KEV vulnerabilities | `cve_id`, `vulnerability_name`, `date_added`, `impact`, `plain_advice` |
| `threat_feed_state` | CISA KEV sync cursor & errors | `feed_name`, `catalog_version`, `last_success_at`, `last_error` |
| `awareness_progress` | Awareness quiz answers & score | `user_id`, `session_key`, `module_id`, `selected_option`, `is_correct` |
| `contact_messages` | Contact form submissions | `name`, `email`, `message`, `created_at` |

---

## 3. How to Switch or Reset the Database

### Switch Local SQLite → PostgreSQL
1. Provision a free PostgreSQL database (Neon, Supabase, or Railway).
2. Add `DATABASE_URL="postgresql://..."` to `breachwyre-backend/.env`.
3. Restart `py main.py` inside `breachwyre-backend/` — all 12 tables, triggers, and initial admin user are created automatically.

### Reset Local Development Database
1. Stop the FastAPI server.
2. Delete `breachwyre-backend/breachwyre.db` (and optionally clear `breachwyre-backend/evidence_objects/`).
3. Start `py main.py` — a fresh database is initialized immediately.

---

## 4. How to Safely Modify or Add Tables/Columns

1. **Adding a New Table:** Define a new `class YourModel(Base):` in `breachwyre-backend/app/models/database.py`. On next server startup, `Base.metadata.create_all(bind=engine)` creates it automatically.
2. **Adding a Column to an Existing Table:**
   - Add the `Column(...)` to the model in `app/models/database.py`.
   - Also add `("new_column", "VARCHAR(...) DEFAULT ...")` to `_add_missing_columns(...)` inside `_upgrade_legacy_tables()` in `app/models/database.py` so existing SQLite/PostgreSQL databases get the `ALTER TABLE` automatically without manual SQL.
3. **Never Modify `audit_logs` Rows:** Both ORM listeners and DB triggers forbid `UPDATE` and `DELETE` on `audit_logs`. Only append new rows via `record_audit_event()` in `app/services/audit.py`.

---

## 5. Multilingual AI Guide Configuration

- **Default (Offline Retrieval Mode):** [guide_ai.py](file:///C:/Users/PMYLS/OneDrive/Desktop/Breachwyre/breachwyre-backend/app/services/guide_ai.py) uses pure-Python TF-IDF matching over grounded platform knowledge in `en`, `ur`, `hi`, `ar`, and `es` via `POST /api/guide/ask` (no external API key required).
- **Optional External LLM Refinement:** To enable optional LLM phrasing grounded in the retrieved reference, set `LLM_API_KEY` (and optionally `LLM_BASE_URL` / `LLM_MODEL`) in `breachwyre-backend/.env`.
