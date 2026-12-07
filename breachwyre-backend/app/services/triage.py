"""Rule-based service classification, team specialist matching, health scoring, and artifact checks."""

import base64
import hashlib
import re
from typing import Optional, Tuple

import requests
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.config import SessionLocal, VT_API_KEY
from app.models.database import ActivityLog, Attachment, ServiceRequest, User

SERVICE_LABELS = {
    "Web & App Pentest": ("Penetration Testing", 6),
    "Security Audit & Hardening": ("Security Audit", 5),
    "Team Awareness Workshop": ("Cyber Awareness", 3),
    "Incident Triage": ("Incident Response", 7),
}


def classify_request(service_type: str, description: str) -> Tuple[str, int, str]:
    """Classify request category, severity (1-10), and concise triage note."""
    desc = (description or "").lower()

    if service_type == "Web & App Pentest":
        severity = 6 if any(k in desc for k in ("payment", "login", "api", "admin", "production")) else 5
        return (
            "Penetration Testing",
            severity,
            "Scoped for web/API security testing and remediation walkthrough.",
        )

    if service_type == "Team Awareness Workshop":
        return (
            "Cyber Awareness",
            3,
            "Queued for phishing readiness review and awareness session planning.",
        )

    if service_type == "Security Audit & Hardening":
        severity = 7 if any(k in desc for k in ("public", "bucket", "root", "exposed", "ssh")) else 5
        return (
            "Cloud & Server Hardening",
            severity,
            "Queued for configuration and access-control review.",
        )

    if any(k in desc for k in ("ransom", "encrypt", "locked files", "bitcoin", "decrypt")):
        return (
            "Ransomware",
            10,
            "Urgent priority: disconnect affected hosts from the network and preserve logs.",
        )
    if any(k in desc for k in ("ddos", "flood", "traffic spike", "botnet", "down")):
        return (
            "DDoS & Availability",
            8,
            "High priority traffic and server availability review.",
        )
    if any(k in desc for k in ("malware", "trojan", "backdoor", "payload", "virus", "exe")):
        return (
            "Malware Analysis",
            9,
            "High priority artifact inspection and persistence check.",
        )
    if any(k in desc for k in ("phish", "fake email", "scam", "otp", "clicked link", "credential")):
        return (
            "Phishing & Credential Risk",
            7,
            "Reset affected passwords, revoke active sessions, and review email headers.",
        )
    if any(k in desc for k in ("sql", "xss", "hacked website", "defaced", "admin panel", "api")):
        return (
            "Web Compromise",
            8,
            "Application log review and vulnerability verification queued.",
        )

    base_cat, base_sev = SERVICE_LABELS.get(service_type, ("Incident Response", 6))
    return (
        base_cat,
        base_sev,
        "Request logged and waiting for specialist review.",
    )


def match_team_specialist(db: Session, category: str) -> Optional[User]:
    """Select an available approved Specialist matching the category and lowest active workload."""
    domain_keywords = {
        "Penetration Testing": ["Penetration", "Pentest", "Web", "OWASP"],
        "Web Compromise": ["Penetration", "Incident", "Web"],
        "Cyber Awareness": ["Awareness", "Phishing"],
        "Phishing & Credential Risk": ["Awareness", "Incident", "Phishing"],
        "Cloud & Server Hardening": ["Cloud", "Network", "Hardening", "Identity"],
        "DDoS & Availability": ["Network", "Hardening", "Infrastructure"],
        "Ransomware": ["Incident", "Malware", "Response"],
        "Malware Analysis": ["Incident", "Malware", "Response"],
    }

    candidates = (
        db.query(User)
        .filter(User.role == "Specialist", User.is_approved == True)
        .order_by(User.id.asc())
        .all()
    )
    if not candidates:
        return None

    active_counts = dict(
        db.query(ServiceRequest.specialist_id, func.count(ServiceRequest.id))
        .filter(ServiceRequest.status != "Resolved", ServiceRequest.specialist_id.isnot(None))
        .group_by(ServiceRequest.specialist_id)
        .all()
    )

    keywords = domain_keywords.get(category, [])

    def score_member(member: User) -> tuple:
        exp_text = f"{member.specialty or ''} {member.title or ''}".lower()
        domain_match = 1 if any(kw.lower() in exp_text for kw in keywords) else 0
        workload = active_counts.get(member.id, 0)
        return (-domain_match, workload, member.id)

    candidates.sort(key=score_member)
    return candidates[0]


def calculate_security_score(findings: list) -> int:
    """Compute a 0-100 posture score based on open findings."""
    if not findings:
        return 100
    penalties = {"Critical": 28, "High": 18, "Medium": 10, "Low": 4, "Info": 1}
    total_penalty = 0
    for f in findings:
        if getattr(f, "status", "Open") == "Open":
            total_penalty += penalties.get(getattr(f, "severity", "Medium"), 8)
    return max(5, 100 - total_penalty)


def scan_attachment_background(attachment_id: int) -> None:
    """Check attachment SHA-256 hash and extracted IPv4 indicators reusing SessionLocal()."""
    db = SessionLocal()
    try:
        att = db.query(Attachment).filter(Attachment.id == attachment_id).first()
        if not att:
            return

        raw_content = att.content_data or ""
        if raw_content.startswith("data:") and "," in raw_content:
            try:
                raw_bytes = base64.b64decode(raw_content.split(",", 1)[1])
            except Exception:
                raw_bytes = raw_content.encode("utf-8", errors="ignore")
        else:
            raw_bytes = raw_content.encode("utf-8", errors="ignore")

        file_hash = hashlib.sha256(raw_bytes).hexdigest()
        req = db.query(ServiceRequest).filter(ServiceRequest.id == att.request_id).first()
        description = req.description if req else ""

        ips = re.findall(r"(?:\d{1,3}\.){3}\d{1,3}", description)
        urls = re.findall(r"https?://[^\s<>\"']+", description)

        local_notes = []
        if ips:
            local_notes.append(f"IPs noted: {', '.join(ips[:3])}")
        if urls:
            local_notes.append(f"{len(urls[:2])} URL(s) in description")

        if not VT_API_KEY:
            summary = "SHA-256 checksum recorded. VirusTotal API key not configured."
            if local_notes:
                summary += " " + " · ".join(local_notes) + "."
            att.scan_status = "Complete"
            att.scan_report = summary
            db.add(
                ActivityLog(
                    request_id=att.request_id,
                    actor_name="System",
                    action=f"Attachment checksum verified: {summary}",
                )
            )
            db.commit()
            return

        headers = {"x-apikey": VT_API_KEY}
        ioc_flags = []
        for ip in ips[:2]:
            try:
                ip_res = requests.get(f"https://www.virustotal.com/api/v3/ip_addresses/{ip}", headers=headers, timeout=6)
                if ip_res.status_code == 200:
                    stats = ip_res.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                    mal = stats.get("malicious", 0)
                    if mal > 0:
                        ioc_flags.append(f"IP {ip} flagged malicious ({mal} vendors)")
            except Exception:
                pass

        file_report = "SHA-256 checked"
        try:
            res = requests.get(f"https://www.virustotal.com/api/v3/files/{file_hash}", headers=headers, timeout=8)
            if res.status_code == 200:
                stats = res.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                malicious = stats.get("malicious", 0)
                undetected = stats.get("undetected", 0)
                if malicious > 0:
                    file_report = f"Flagged malicious by {malicious} vendors"
                else:
                    file_report = f"No detections on VirusTotal (0/{undetected})"
            elif res.status_code == 404:
                file_report = "Hash not found in VirusTotal database"
            else:
                file_report = f"VirusTotal returned status {res.status_code}"
        except Exception as exc:
            file_report = f"Checksum verified (VirusTotal unreachable: {exc})"

        combined = " · ".join([file_report] + ioc_flags + local_notes)
        att.scan_status = "Complete"
        att.scan_report = combined
        db.add(
            ActivityLog(
                request_id=att.request_id,
                actor_name="System",
                action=f"VirusTotal check complete: {combined}",
            )
        )
        db.commit()
    except Exception as exc:
        try:
            att = db.query(Attachment).filter(Attachment.id == attachment_id).first()
            if att:
                att.scan_status = "Error"
                att.scan_report = f"Check error: {exc}"
                db.commit()
        except Exception:
            pass
    finally:
        db.close()
