# 🛡️ ShieldSource: AI-Assisted Cyber Incident Response Platform

ShieldSource is a modern, lightweight Incident Response platform designed specifically for resource-constrained organizations (SMEs). It bridges the gap between expensive Enterprise SOAR platforms and generic IT ticketing systems.

## ✨ Core Features
* **🧠 Real-Time AI Triage:** Uses a custom-trained **Scikit-Learn Machine Learning model (TF-IDF + LinearSVC)** hosted on a Python FastAPI microservice to instantly categorize threats (Phishing, Malware, Unauthorized Access) and assign severity scores.
* **🔒 Evidence Integrity (Chain of Custody):** Automatically computes a **SHA-256 cryptographic hash** of all uploaded evidence the exact second it hits the server to mathematically prove it has never been tampered with.
* **🔐 AES-256 Confidentiality:** Encrypts all digital evidence at rest using **AES-256-CBC encryption**. 
* **👥 Role-Based Access Control (RBAC):** Distinct dashboards for Victims (reporting), Experts (investigation & decryption), and Admins (system oversight).
* **📜 NIST SP 800-61 Compliance:** Features an immutable, forensic Audit Trail recording every system action.

## 🏗️ System Architecture
ShieldSource is built using a professional decoupled architecture:
1. **Frontend:** React.js + Vite + Tailwind CSS (Component-based UI)
2. **Backend API:** Node.js + Express + Sequelize ORM (Strict MVC pattern: `routes/`, `models/`, `middleware/`, `config/`)
3. **AI Microservice:** Python + FastAPI + Scikit-Learn (Loads `.pkl` models into RAM for instant REST API predictions)
4. **Database:** MySQL 8

## 🚀 Recent Updates (FYP-1 Finalization)
* **Real Machine Learning Engine:** Upgraded the AI triage from a mocked keyword-heuristic to a fully trained `LinearSVC` machine learning model.
* **Hybrid Dataset:** Created `cyber_dataset.csv`, a custom dataset mapping realistic cybersecurity incident descriptions to specific threat categories to train the AI.
* **Backend Refactoring:** Completely restructured the monolithic Node.js server into a professional, scalable **MVC (Model-View-Controller)** architecture.
* **Forensic Decryption Tool:** Added `decrypt_tool.js`, a standalone CLI script allowing admins/investigators to manually decrypt AES-256 database evidence without using the UI.

## ⚙️ How to Run Locally

### 1. Start the Frontend
```bash
cd shieldsource-frontend
npm install
npm run dev
```
*(Runs on http://localhost:5173)*

### 2. Start the Backend (API Server)
```bash
cd shieldsource-backend
npm install
npm run start
```
*(Runs on http://localhost:3000)*

### 3. Start the AI Microservice
```bash
cd shieldsource-backend
pip install fastapi uvicorn scikit-learn pandas joblib
python triage_engine.py
```
*(Runs on http://127.0.0.1:8000)*

## 🔑 Demo Accounts (Pre-Seeded)
* **Malware Expert:** `expert@shieldsource.com` / `expert@123`
* **Phishing Expert:** `social@shieldsource.com` / `expert@123`
* **Unauthorized Access Expert:** `facebook@shieldsource.com` / `expert@123`
* **System Admin:** `admin@shieldsource.com` / `admin@123`
