"""Best-effort PII and secret redaction for text and log evidence artifacts.

HONEST LIMITATIONS (for FYP defense & documentation):
- Deterministic regex matching reduces accidental exposure of common secrets/PII
  (AWS keys, JWTs, Bearer tokens, PEM private keys, key=value secrets, emails,
  SSN-like IDs, and Luhn-valid card numbers) in UTF-8 text/log artifacts.
- It does NOT inspect binary/compressed/image payloads (e.g., PNG screenshots or
  PDF streams) and cannot guarantee 100% recall on obfuscated or bespoke tokens.
- Redaction runs BEFORE server-side SHA-256 hashing and storage so the persisted
  digest matches the stored (redacted) artifact.
"""

import re
from typing import Dict, List, Tuple

TEXT_EXTENSIONS = {".txt", ".log", ".json", ".csv", ".xml", ".yaml", ".yml", ".har", ".conf", ".ini", ".env"}
TEXT_MIME_PREFIXES = ("text/", "application/json", "application/xml", "application/x-ndjson")

_PEM_RE = re.compile(
    r"-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----",
    re.MULTILINE,
)
_AWS_KEY_RE = re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")
_JWT_RE = re.compile(r"\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b")
_BEARER_RE = re.compile(r"(?i)(Authorization\s*:\s*Bearer\s+|Bearer\s+)[A-Za-z0-9._~+/=-]{12,}")
_KV_SECRET_RE = re.compile(
    r"(?i)\b(password|passwd|pwd|secret|api_key|apikey|access_token|refresh_token|private_key|client_secret)\b(\s*[:=]\s*)([\"']?)([^\s\"',;}{]{4,})(\3)"
)
_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_SSN_RE = re.compile(r"\b\d{3}-\d{2}-\d{4}\b")
_CARD_CANDIDATE_RE = re.compile(r"\b(?:\d[ -]?){13,16}\b")


def _luhn_valid(digits: str) -> bool:
    if not (13 <= len(digits) <= 16) or not digits.isdigit():
        return False
    total = 0
    reverse = digits[::-1]
    for idx, ch in enumerate(reverse):
        n = int(ch)
        if idx % 2 == 1:
            n *= 2
            if n > 9:
                n -= 9
        total += n
    return total % 10 == 0


def is_text_artifact(file_name: str, mime_type: str | None) -> bool:
    lower_name = (file_name or "").lower()
    lower_mime = (mime_type or "").lower()
    if any(lower_name.endswith(ext) for ext in TEXT_EXTENSIONS):
        return True
    if any(lower_mime.startswith(pref) for pref in TEXT_MIME_PREFIXES):
        return True
    return False


def redact_text_secrets(text: str) -> Tuple[str, int, Dict[str, int]]:
    """Redact common credentials and PII from text/log content, returning (clean_text, count, breakdown)."""
    counts: Dict[str, int] = {}

    def _sub(label: str, pattern: re.Pattern, repl, current: str) -> str:
        new_text, n = pattern.subn(repl, current)
        if n:
            counts[label] = counts.get(label, 0) + n
        return new_text

    out = _sub("private_key", _PEM_RE, "[PRIVATE_KEY_REDACTED]", text)
    out = _sub("aws_access_key", _AWS_KEY_RE, "[AWS_KEY_REDACTED]", out)
    out = _sub("jwt_token", _JWT_RE, "[JWT_REDACTED]", out)
    out = _sub("bearer_token", _BEARER_RE, r"\1[TOKEN_REDACTED]", out)
    out = _sub("kv_secret", _KV_SECRET_RE, r"\1\2\3[SECRET_REDACTED]\5", out)
    out = _sub("email", _EMAIL_RE, "[EMAIL_REDACTED]", out)
    out = _sub("ssn", _SSN_RE, "[SSN_REDACTED]", out)

    def _card_repl(match: re.Match) -> str:
        raw = match.group(0)
        digits = re.sub(r"\D", "", raw)
        if _luhn_valid(digits):
            counts["payment_card"] = counts.get("payment_card", 0) + 1
            return "[CARD_REDACTED]"
        return raw

    out = _CARD_CANDIDATE_RE.sub(_card_repl, out)
    total = sum(counts.values())
    return out, total, counts


def redact_artifact_bytes(raw_bytes: bytes, file_name: str, mime_type: str | None) -> Tuple[bytes, int, str]:
    """Apply text redaction when the artifact is a text/log file; pass binary files through."""
    if not is_text_artifact(file_name, mime_type):
        return raw_bytes, 0, "Binary/non-text artifact: automated text redaction not applicable."

    try:
        decoded = raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        decoded = raw_bytes.decode("utf-8", errors="replace")

    redacted_text, total, breakdown = redact_text_secrets(decoded)
    if total == 0:
        return redacted_text.encode("utf-8"), 0, "No common PII/secret patterns detected."

    parts: List[str] = [f"{k}={v}" for k, v in sorted(breakdown.items())]
    summary = f"Redacted {total} sensitive token(s): " + ", ".join(parts)
    return redacted_text.encode("utf-8"), total, summary
