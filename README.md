# 🛡️ ShieldSource

**An AI-Assisted Cyber Incident Response Platform for Resource-Constrained Organizations**

> Final Year Project (FYP-1) — Institute of Mathematics & Computer Science, University of Sindh, Jamshoro  
> Supervised by Ms. Afia Bhutto

---

## 🏗️ Architecture

| Layer | Technology |
|-------|-----------|
| **Frontend** | React, Vite, Tailwind CSS |
| **Backend** | Node.js, Express, Sequelize ORM |
| **Database** | MySQL (via XAMPP) |
| **AI Engine** | Python FastAPI, TF-IDF + LinearSVC |
| **Security** | SHA-256 hashing, AES-256-CBC encryption, bcrypt authentication, JWT sessions |

## ✨ Key Features

- **Role-Based Access Control** — Victim (Employee), Security Expert, and System Admin portals
- **SHA-256 Evidence Hashing** — Tamper-proof integrity fingerprinting at intake
- **AES-256 Encryption at Rest** — All evidence is encrypted before database storage
- **AI Triage Engine** — Automatic incident classification (Phishing, Malware, Unauthorized Access) with severity scoring
- **Auto-Assignment** — Round-robin load-balanced routing to security experts
- **Full Audit Trail** — NIST SP 800-61 compliant logging of all system actions
- **Incident Lifecycle** — Open → In Progress → Resolved status tracking

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [XAMPP](https://www.apachefriends.org/) (for MySQL)
- [Python](https://www.python.org/) (v3.9+)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/ShieldSource.git
cd ShieldSource
```

### 2. Setup the Database

1. Open **XAMPP Control Panel** and start **MySQL**
2. Open **phpMyAdmin** (http://localhost/phpmyadmin)
3. Create a new database called `shieldsource`

### 3. Setup the Backend

```bash
cd shieldsource-backend
npm install
```

Create a `.env` file:
```
ENCRYPTION_KEY=8f434346648f6b96b34d283c79a40552d4b9671d2b8b9813589b9104c86b35d5
JWT_SECRET=shieldsource_jwt_secret_key_2026
```

Start the server:
```bash
node server.js
```

### 4. Setup the Frontend

```bash
cd shieldsource-frontend
npm install
npm run dev
```

### 5. (Optional) Start the AI Triage Engine

```bash
cd shieldsource-backend
pip install fastapi uvicorn scikit-learn pydantic
python triage_engine.py
```

## 👥 Pre-seeded Accounts

| Role | Email | Password |
|------|-------|----------|
| Security Expert | `expert@shieldsource.com` | `expert@123` |
| System Admin | `admin@shieldsource.com` | `admin@123` |
| Victim/Employee | *Register through the portal* | — |

## 📁 Project Structure

```
ShieldSource/
├── shieldsource-backend/
│   ├── server.js            # Express API server
│   ├── triage_engine.py     # Python FastAPI AI service
│   ├── .env                 # Secret keys (not in repo)
│   └── package.json
├── shieldsource-frontend/
│   ├── src/
│   │   ├── App.jsx          # Main React application
│   │   └── index.css        # Global styles
│   └── package.json
└── README.md
```

## 🔐 Security Pipeline

```
User Upload → SHA-256 Hash → AES-256 Encrypt → AI Classify → Auto-Assign Expert → Save to MySQL
```

## 📄 License

This project is developed for academic purposes as part of the FYP-1 program at the University of Sindh, Jamshoro.
