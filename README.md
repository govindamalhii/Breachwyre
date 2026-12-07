# Breachwyre — Cybersecurity Services & Awareness Platform

Breachwyre is a straightforward web and mobile-ready platform for a cybersecurity team to manage penetration testing requests, incident triage, structured vulnerability findings, and interactive cyber awareness training.

---

## Architecture

```text
Breachwyre/
├── breachwyre-backend/          # Modular Python FastAPI Backend
│   ├── main.py                  # Uvicorn entrypoint
│   ├── requirements.txt
│   └── app/
│       ├── main.py              # App factory, CORS, security headers, startup seeding
│       ├── core/                # Config, DB engine, JWT & bcrypt utilities
│       ├── models/              # SQLAlchemy ORM models & idempotent migrations
│       ├── schemas/             # Pydantic request/response schemas
│       ├── services/
│       │   ├── triage.py        # Request classification, team matching, health score, VirusTotal check
│       │   └── awareness.py     # Interactive awareness scenarios & CISA KEV advisories
│       └── routers/             # auth, cases, team, awareness, chat (WebSocket), public
└── breachwyre-frontend/         # React + Vite + Tailwind CSS v4 (Web + Mobile App Ready)
    ├── capacitor.config.json    # Capacitor config for Android/iOS builds
    ├── public/manifest.json     # PWA installable web manifest
    └── src/
        ├── components/          # Navbar (with mobile bottom bar), ChatInterface, EvidenceViewer
        └── pages/               # Landing, AwarenessPage, Client/Specialist/Admin Dashboards
```

---

## Core Features

1. **Team-Managed Security Services:**
   - **Client Workspace:** Submit requests for Penetration Testing, Incident Triage, Server Hardening, or Awareness Workshops; attach logs/screenshots (hashed with SHA-256); track case progress; and mark findings as fixed.
   - **Specialist Queue:** View assigned cases, update workflow stages (`Submitted` → `Triaged` → `In Progress` → `Verification` → `Resolved`), log findings (`Critical`–`Info`) with fix instructions, and inspect uploaded artifacts.
   - **Team Lead (Admin) Dashboard:** Add or approve team specialists, assign/reassign cases, and review chronological audit logs.
2. **Real-Time Case Chat:** Authenticated WebSocket messaging per case with image attachments and read receipts.
3. **Cyber Awareness Hub (`/awareness`):** Interactive phishing and security hygiene scenarios with persisted readiness scoring, practical checklists, and live US CISA Known Exploited Vulnerabilities (KEV) advisories.

---

## Running Locally

### 1. Start the Python Backend
```powershell
cd breachwyre-backend
py -m pip install -r requirements.txt
py main.py
```
The API runs at `http://127.0.0.1:3000` (Swagger docs at `/docs`).

### 2. Start the Frontend
```powershell
cd breachwyre-frontend
npm install
npm run dev
```
The web app runs at `http://localhost:5173`.

---

## Converting & Running as a Mobile App (Android / iOS)

1. **Configure Backend URL:** Create `breachwyre-frontend/.env` and set `VITE_API_URL` to your deployed backend URL (e.g., `https://your-api-domain.com/api`).
2. **Build the Production Bundle:**
   ```powershell
   cd breachwyre-frontend
   npm run build
   ```
3. **Wrap with Capacitor:**
   ```powershell
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npx cap sync android
   npx cap open android
   ```
   From Android Studio, click **Run** to launch on an Android phone/emulator or build an APK via **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
4. **Install Directly as a PWA (No Android Studio Needed):** Open the hosted HTTPS site on Chrome (Android) or Safari (iOS) and tap **Add to Home Screen / Install App**.
