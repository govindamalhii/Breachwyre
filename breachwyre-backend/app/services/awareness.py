"""Interactive Cyber Awareness Lab modules, checklists, and plain-language CVE advisories."""

from typing import Dict, List

AWARENESS_MODULES: List[Dict] = [
    {
        "id": "phish-invoice",
        "category": "Email Phishing",
        "difficulty": "Beginner",
        "title": "The Urgent Payroll Update Email",
        "scenario": (
            "From: hr-payroll@company-support-portal.com\n"
            "Subject: URGENT: Verify bank details within 2 hours or salary will be delayed\n"
            "Body: Dear Employee, click http://company-payroll-verify.tk/login to confirm your banking OTP."
        ),
        "question": "What is the strongest red flag proving this is a phishing attempt?",
        "options": [
            "It mentions payroll and employees.",
            "Look-alike external domain (.com vs .tk), artificial 2-hour panic, and asking for an OTP.",
            "It was sent during business hours.",
            "It has a subject line in uppercase.",
        ],
        "correct_index": 1,
        "explanation": (
            "Attackers combine look-alike domains and false urgency ('within 2 hours') to stop you from verifying. "
            "Legitimate HR teams never ask for banking OTPs on external `.tk` links."
        ),
        "takeaway": "Always check the real sender domain and verify urgent financial requests via a second channel.",
    },
    {
        "id": "oauth-consent",
        "category": "Account Takeover",
        "difficulty": "Intermediate",
        "title": "Suspicious 'Document Viewer' App Permission",
        "scenario": (
            "You receive a shared PDF link. Clicking it opens a real Google/Microsoft login screen asking you to "
            "'Allow DocumentSync Pro to read all your emails, contacts, and send mail on your behalf'."
        ),
        "question": "Why is this dangerous even though the login page is real?",
        "options": [
            "PDFs cannot be opened in browsers.",
            "It is an OAuth consent phishing attack granting a rogue app permanent mailbox access without stealing your password.",
            "Google and Microsoft never support third-party apps.",
            "The file size might be too large.",
        ],
        "correct_index": 1,
        "explanation": (
            "OAuth phishing abuses real login screens so MFA doesn't block the attacker—you manually grant the rogue app "
            "permission tokens to read and forward your inbox."
        ),
        "takeaway": "Never grant third-party apps full email/drive permissions just to view a shared document.",
    },
    {
        "id": "mfa-fatigue",
        "category": "Identity Security",
        "difficulty": "Intermediate",
        "title": "Repeated Midnight MFA Prompts",
        "scenario": (
            "At 1:40 AM, your phone buzzes with 7 consecutive 'Approve Sign-In?' push notifications while you are asleep "
            "and not trying to log in anywhere."
        ),
        "question": "What should you do immediately?",
        "options": [
            "Tap Approve once so the buzzing stops.",
            "Put the phone on silent and ignore it until next month.",
            "Deny the prompt, change your password right away, and report it to your security team.",
            "Uninstall your authenticator app.",
        ],
        "correct_index": 2,
        "explanation": (
            "This is MFA Fatigue (prompt bombing). It means an attacker already has your valid password and is trying "
            "to annoy you into tapping Approve."
        ),
        "takeaway": "Never approve an MFA prompt you did not initiate—it proves your password is compromised.",
    },
    {
        "id": "exposed-env",
        "category": "Developer Hygiene",
        "difficulty": "Intermediate",
        "title": "Leaked `.env` File in a Repository",
        "scenario": (
            "A team member accidentally commits `.env` containing `DB_PASSWORD` and `AWS_SECRET_ACCESS_KEY` to a public GitHub repo, "
            "then makes a second commit 5 minutes later deleting the `.env` file."
        ),
        "question": "Is the application safe now that `.env` was deleted in the new commit?",
        "options": [
            "Yes, because the latest commit no longer shows the file.",
            "No—automated bots scrape commits in seconds and git history still holds the secrets; every exposed key must be rotated immediately.",
            "Only if the repository has fewer than 10 stars.",
            "Yes, if the developer renames the variables.",
        ],
        "correct_index": 1,
        "explanation": (
            "Deleting a file in a later commit leaves it permanently visible in Git commit history, and automated scanners "
            "harvest exposed keys within seconds of a public push."
        ),
        "takeaway": "Add `.env` to `.gitignore` from day one and immediately rotate any key that ever touches Git history.",
    },
    {
        "id": "ransom-macro",
        "category": "Malware Defense",
        "difficulty": "Beginner",
        "title": "Invoice.zip with 'Enable Content' Prompt",
        "scenario": (
            "You download `Overdue_Invoice_884.docm` from an unknown vendor. When opened, Word shows a yellow bar: "
            "'SECURITY WARNING: Macros have been disabled. Click Enable Content to view invoice'."
        ),
        "question": "What happens if you click 'Enable Content'?",
        "options": [
            "It translates the document into PDF.",
            "Embedded macro scripts can execute PowerShell/payloads to install malware or ransomware.",
            "It verifies the sender's digital signature.",
            "Nothing—Word documents cannot run code.",
        ],
        "correct_index": 1,
        "explanation": (
            "`.docm` / `.xlsm` files with macros are one of the most common initial access vectors for ransomware. "
            "Never enable macros on unsolicited attachments."
        ),
        "takeaway": "Keep macros disabled by default and verify unexpected invoices directly with the vendor.",
    },
    {
        "id": "public-wifi",
        "category": "Network Safety",
        "difficulty": "Beginner",
        "title": "Unencrypted Admin Panel on Public Wi-Fi",
        "scenario": (
            "While working at a cafe on open Wi-Fi, you see an admin dashboard running on `http://` (no padlock) "
            "and a popup offering a 'Free Wi-Fi Certificate Update'."
        ),
        "question": "What is the safest course of action?",
        "options": [
            "Install the popup certificate so the site loads faster.",
            "Log in quickly before anyone notices.",
            "Refuse the certificate, avoid `http://` admin logins on open Wi-Fi, and use mobile hotspot or a trusted VPN.",
            "Clear browser cookies and continue.",
        ],
        "correct_index": 2,
        "explanation": (
            "Open Wi-Fi networks allow traffic interception and rogue certificate prompts (MITM attacks). "
            "Admin panels must always use HTTPS and be accessed over trusted connections."
        ),
        "takeaway": "Never install unknown Wi-Fi certificates or send credentials over plain HTTP.",
    },
]

HYGIENE_CHECKLISTS: List[Dict] = [
    {
        "id": "org-basics",
        "title": "5-Minute Startup & SME Security Baseline",
        "audience": "Founders, Admins & Small Teams",
        "items": [
            "Enable MFA on email, GitHub, domain registrar, and cloud consoles.",
            "Use unique 14+ character passwords stored in a password manager.",
            "Keep automatic OS, browser, and CMS/plugin updates turned on.",
            "Maintain at least one offline or immutable weekly backup of critical data.",
            "Run a web/API penetration test before every major product release.",
        ],
    },
    {
        "id": "breach-first-aid",
        "title": "What To Do in the First 10 Minutes of a Cyber Incident",
        "audience": "Anyone Facing a Suspected Attack",
        "items": [
            "Do NOT panic-wipe or format infected devices before saving key logs/screenshots.",
            "Disconnect compromised laptops/servers from Wi-Fi or Ethernet to stop spread.",
            "Change passwords and revoke active sessions from a separate, clean device.",
            "Take clear photos or exports of suspicious emails, ransom notes, or unknown logins.",
            "Open a Breachwyre Incident Triage request so a team specialist can guide containment.",
        ],
    },
]


def get_public_modules() -> List[Dict]:
    """Return awareness scenarios without leaking the answer index before submission."""
    return [
        {
            "id": m["id"],
            "category": m["category"],
            "difficulty": m["difficulty"],
            "title": m["title"],
            "scenario": m["scenario"],
            "question": m["question"],
            "options": m["options"],
        }
        for m in AWARENESS_MODULES
    ]


def evaluate_module_answer(module_id: str, selected_option: int) -> Dict:
    for m in AWARENESS_MODULES:
        if m["id"] == module_id:
            is_correct = selected_option == m["correct_index"]
            return {
                "module_id": module_id,
                "is_correct": is_correct,
                "correct_index": m["correct_index"],
                "explanation": m["explanation"],
                "takeaway": m["takeaway"],
            }
    return {}


def enrich_cve_plain_language(cve_id: str, vuln_name: str, date_added: str) -> Dict:
    """Turn a raw CISA KEV vulnerability entry into human-readable advice."""
    name_lower = (vuln_name or "").lower()
    if any(k in name_lower for k in ("command injection", "remote code", "rce", "execution")):
        advice = "Attackers can run unauthorized commands remotely. Patch the affected appliance or restrict public admin ports immediately."
        impact = "Critical"
    elif any(k in name_lower for k in ("authentication bypass", "privilege escalation", "auth")):
        advice = "Allows attackers to skip login checks or gain admin access. Apply vendor patches and audit recent admin logins."
        impact = "High"
    elif any(k in name_lower for k in ("buffer overflow", "memory", "deserialization")):
        advice = "Can crash services or allow code execution via crafted requests. Update firmware/software to the vendor's fixed release."
        impact = "High"
    else:
        advice = "Actively exploited in the wild per CISA. Verify whether this software is in your stack and apply vendor updates."
        impact = "Elevated"

    return {
        "cve": cve_id,
        "name": vuln_name,
        "date": date_added,
        "impact": impact,
        "plain_advice": advice,
    }
