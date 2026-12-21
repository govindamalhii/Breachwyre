"""Isolated evidence object storage with server-side SHA-256 hashing & integrity verification.

SECURITY & LIMITATIONS NOTE:
- Evidence artifact bytes are stored in a dedicated object storage directory
  (EVIDENCE_STORAGE_DIR) outside any unauthenticated static route, while SQL
  stores only attachment metadata, storage_key, and SHA-256 digest.
- Server-side SHA-256 hashing proves POST-UPLOAD integrity (detecting tampering or
  corruption after the server ingested and stored the artifact). It does NOT prove
  pre-upload authenticity (whether a compromised client modified the file prior to
  upload) nor does it establish independent trusted timestamping outside the server.
"""

import base64
import hashlib
import hmac
import os
import uuid
from dataclasses import dataclass
from typing import Optional, Tuple

from fastapi import HTTPException

from app.core import config as app_config
from app.models.database import Attachment
from app.services.redaction import redact_artifact_bytes

MAX_EVIDENCE_BYTES = 5 * 1024 * 1024  # 5 MiB


@dataclass
class StoredEvidence:
    storage_key: str
    sha256_hash: str
    byte_size: int
    mime_type: Optional[str]
    redaction_count: int
    redaction_summary: str


def decode_evidence_payload(evidence_content: str, explicit_mime: Optional[str] = None) -> Tuple[bytes, Optional[str]]:
    """Decode either a base64 data URI or plain UTF-8 text payload into raw bytes."""
    mime_type = explicit_mime
    raw_content = evidence_content or ""
    if raw_content.startswith("data:") and "," in raw_content:
        header, b64_part = raw_content.split(",", 1)
        if ";" in header:
            mime_type = header[5 : header.index(";")]
        try:
            raw_bytes = base64.b64decode(b64_part, validate=True)
        except Exception:
            raw_bytes = base64.b64decode(b64_part + "==")
    else:
        raw_bytes = raw_content.encode("utf-8", errors="replace")

    if len(raw_bytes) > MAX_EVIDENCE_BYTES:
        raise HTTPException(status_code=413, detail="Evidence file exceeds 5MB limit.")
    return raw_bytes, mime_type


def _object_path(storage_key: str) -> str:
    safe_key = os.path.basename(storage_key)
    base_dir = os.path.abspath(app_config.EVIDENCE_STORAGE_DIR)
    os.makedirs(base_dir, exist_ok=True)
    full = os.path.abspath(os.path.join(base_dir, safe_key))
    if not full.startswith(base_dir):
        raise ValueError("Invalid object storage key path traversal attempt.")
    return full


def store_evidence_bytes(raw_bytes: bytes, file_name: str, mime_type: Optional[str]) -> StoredEvidence:
    """Redact text secrets/PII, hash bytes server-side with SHA-256, and write to object storage."""
    if len(raw_bytes) > MAX_EVIDENCE_BYTES:
        raise HTTPException(status_code=413, detail="Evidence file exceeds 5MB limit.")

    processed_bytes, redaction_count, redaction_summary = redact_artifact_bytes(raw_bytes, file_name, mime_type)
    sha256_hash = hashlib.sha256(processed_bytes).hexdigest()
    storage_key = f"{uuid.uuid4().hex}.bin"
    dest_path = _object_path(storage_key)

    with open(dest_path, "wb") as f:
        f.write(processed_bytes)

    return StoredEvidence(
        storage_key=storage_key,
        sha256_hash=sha256_hash,
        byte_size=len(processed_bytes),
        mime_type=mime_type,
        redaction_count=redaction_count,
        redaction_summary=redaction_summary,
    )


def load_evidence_bytes(att: Attachment) -> bytes:
    """Read evidence artifact bytes from object storage (or legacy inline content_data fallback)."""
    if att.storage_key:
        path = _object_path(att.storage_key)
        if not os.path.exists(path):
            raise FileNotFoundError(f"Object missing for key {att.storage_key}")
        with open(path, "rb") as f:
            return f.read()

    if att.content_data:
        raw_bytes, _ = decode_evidence_payload(att.content_data, att.mime_type)
        return raw_bytes
    raise FileNotFoundError("No storage object or legacy payload found.")


def render_attachment_preview_data(att: Attachment) -> str:
    """Format object bytes back into a data URI (for binary/images) or UTF-8 text for the UI viewer."""
    raw_bytes = load_evidence_bytes(att)
    mime = (att.mime_type or "").lower()
    if mime.startswith("image/") or mime == "application/pdf":
        b64 = base64.b64encode(raw_bytes).decode("ascii")
        return f"data:{mime};base64,{b64}"
    try:
        return raw_bytes.decode("utf-8")
    except UnicodeDecodeError:
        b64 = base64.b64encode(raw_bytes).decode("ascii")
        fallback_mime = mime or "application/octet-stream"
        return f"data:{fallback_mime};base64,{b64}"


def verify_attachment_integrity(att: Attachment) -> dict:
    """Recompute SHA-256 over the stored object bytes and flag any mismatch against DB metadata."""
    try:
        raw_bytes = load_evidence_bytes(att)
    except FileNotFoundError:
        return {
            "attachment_id": att.id,
            "file_name": att.file_name,
            "expected_sha256": att.sha256_hash,
            "computed_sha256": None,
            "integrity_valid": False,
            "tamper_detected": True,
            "status": "MISSING_OBJECT",
            "byte_size": att.byte_size,
        }

    computed = hashlib.sha256(raw_bytes).hexdigest()
    valid = hmac.compare_digest(computed, att.sha256_hash)
    return {
        "attachment_id": att.id,
        "file_name": att.file_name,
        "expected_sha256": att.sha256_hash,
        "computed_sha256": computed,
        "integrity_valid": valid,
        "tamper_detected": not valid,
        "status": "VERIFIED" if valid else "TAMPERED_OR_CORRUPTED",
        "byte_size": len(raw_bytes),
    }
