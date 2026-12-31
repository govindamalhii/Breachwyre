# Breachwyre — Scoped Cybersecurity Services, Triage & Awareness Platform

Breachwyre is an academic Final Year Project (FYP) web and mobile-ready platform for coordinating scoped penetration test requests, incident triage, structured vulnerability findings, tamper-evident audit logging, and interactive cyber awareness training.

> **Academic / Demo Scope:** Breachwyre is an academic prototype built for FYP evaluation and demonstration. Live penetration tests or incident triage engagements must only target systems for which the requester holds explicit written authorization and an operator-approved **Scope Attestation** record. This project does **not** operate a commercial legal entity, manual SOC vetting pipeline, or real-money payment/escrow service.

---

## Architecture

```text
Breachwyre/
├── ARCHITECTURE_FYP.md            # STRIDE threat model, honest limitations & out-of-scope summary
├── breachwyre-backend/            # Modular Python FastAPI Backend
│   ├── main.py                    # Uvicorn entrypoint
│   ├── requirements.txt
│   ├── tests/                     # Pytest integration suite (RBAC/IDOR, scope, audit, SHA-256, WS, KEV)
│   ├── benchmarks/                # Reproducible WebSocket latency & DB query-count harness
│   └── app/
│       ├── main.py                # App factory, CORS, security headers, rate limiting, error handlers
│       ├── core/                  # Config, DB engine, JWT/bcrypt RBAC, sliding-window rate limiter, errors
│       ├── models/                # SQLAlchemy ORM models, append-only audit triggers & migrations
│       ├── schemas/               # Pydantic validation schemas
│       ├── services/              # Scope guardrails, audit hash chain, redaction, object storage, triage, CISA KEV
│       └── routers/               # auth, scopes, cases, team, awareness, chat (WebSocket + REST), public
└── breachwyre-frontend/           # React + Vite + Tailwind CSS v4 (Web + PWA/Capacitor Ready)
│   ├── capacitor.config.json      # Capacitor config for Android/iOS builds
│   ├── public/manifest.json       # PWA installable web manifest
│   └── src/
│       ├── components/            # Navbar, ChatInterface (WS backfill), EvidenceViewer (SHA-256 verify)
│       ├── utils/                 # CISA KEV fallback cache helper
│       └── pages/                 # Landing, AwarenessPage, Requester/Responder/Admin-Auditor Dashboards
└── breachwyre-mobile/             # Native Flutter Android Mobile App
    ├── lib/
    │   ├── main.dart              # App bootstrap & session state switcher
    │   ├── theme/                 # High-contrast cyber slate/cyan/indigo tokens
    │   ├── services/              # REST + WebSocket client, CISA KEV & multilingual Guide fallback
    │   ├── widgets/               # WireJoinMark, SecurityPostureGauge, AnimatedStagePipeline, SystemStateCard
    │   └── screens/               # AuthScreen, HomeShell, CaseDetailScreen
    └── test/                      # Widget & offline fallback unit tests
```

---

## Implemented Core Features

1. **Strict RBAC & Scope Guardrails:**
   - **4 Roles (`requester`, `responder`, `auditor`, `admin`):** Enforced across REST endpoints and WebSocket handshakes; cross-tenant/IDOR access returns `403` (REST) or `1008` (WebSocket). `auditor` is strictly read-only.
   - **Scope Attestations (`/api/scopes`):** Requesters submit domain/IP/CIDR allowlists, ownership proof references, and expiration timestamps that require explicit `admin` approval before creating or starting an assessment.
2. **Tamper-Evident Evidence & Append-Only Audit Logging:**
   - **Immutable `audit_logs`:** Protected by ORM `before_flush` guards, SQLite/PostgreSQL `BEFORE UPDATE OR DELETE` triggers, and a SHA-256 hash chain (`/api/audit-logs/verify`).
   - **Isolated Object Storage & SHA-256 Verification:** Uploaded artifacts are stored in `EVIDENCE_STORAGE_DIR` separate from SQL metadata and unauthenticated static routes, hashed server-side with SHA-256, and re-verified on demand via `/api/attachments/{id}/verify`. *(Note: server hashing proves post-upload integrity, not pre-upload authenticity, client clock trust, or legal admissibility.)*
   - **Best-Effort Text/Log Redaction:** Redacts common secrets and PII patterns (AWS keys, JWTs, Bearer tokens, PEM private keys, `key=secret`, emails, SSNs, Luhn-valid cards) from UTF-8 text/log attachments before hashing/storage.
3. **War Room Case Chat & Resilient CISA KEV Threat Feed:**
   - **WebSocket + REST Fallback (`/api/cases/{id}/ws`):** JWT-authenticated handshakes, monotonic `seq` numbers per case, `last_seq` / `sync` reconnect backfill, and frame/type validation.
   - **CISA KEV Worker:** Bounded retry/backoff, Pydantic schema validation, idempotent DB upserts, and explicit **Offline / Fallback Cache** degradation when upstream CISA or the backend API is unreachable.
4. **Cyber Awareness Hub (`/awareness`):** Interactive phishing/hygiene scenarios with persisted readiness scoring, practical checklists, and plain-language CISA KEV advisories.

---

## Out of Scope / Future Work
- Real-money escrow, invoicing, Stripe checkout, or payout gateways.
- Automated malware sandboxing / binary detonation containers.
- Fine-tuned SecBERT / transformer ML threat classification (current triage uses deterministic rule/keyword matching plus optional VirusTotal hash/IP lookups).
- Merkle-tree distributed notarization or court-admissible forensic timestamping authorities.
- Third-party background checks or manual SOC credential vetting workflows.

---

## Running & Testing Locally

### 1. Start the Python Backend
```powershell
cd breachwyre-backend
py -m pip install -r requirements.txt
py main.py
```
The API runs at `http://127.0.0.1:3000` (Swagger docs at `/docs`).

### 2. Run Backend Integration Tests & Benchmarks
```powershell
cd breachwyre-backend
py -m pytest -v
py benchmarks/run_benchmarks.py
```

### 3. Start & Build the Frontend
```powershell
cd breachwyre-frontend
npm install
npm run dev
npm run lint
npm run build
```
The web app runs at `http://localhost:5173`.

### 4. Run & Build the Native Flutter Android App
```powershell
cd breachwyre-mobile
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
```
