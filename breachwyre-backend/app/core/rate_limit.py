"""Thread-safe per-user and per-IP sliding-window rate limiter."""

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Optional, Tuple

import jwt
from fastapi import Request
from fastapi.responses import JSONResponse

from app.core import config as app_config


def get_client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    if request.client and request.client.host:
        return request.client.host
    return "unknown"


def _extract_subject_key(request: Request, bucket: str) -> Tuple[str, int]:
    """Return (rate-limit key, max_requests) keyed per user ID when authenticated, else per IP."""
    ip = get_client_ip(request)
    if bucket == "auth":
        return f"auth:ip:{ip}", app_config.RATE_LIMIT_AUTH_MAX

    auth_header = request.headers.get("authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header.split(" ", 1)[1].strip()
        try:
            payload = jwt.decode(token, app_config.SECRET_KEY, algorithms=[app_config.ALGORITHM])
            uid = payload.get("id")
            if uid is not None:
                return f"api:user:{uid}", app_config.RATE_LIMIT_API_MAX
        except Exception:
            pass
    return f"api:ip:{ip}", app_config.RATE_LIMIT_API_MAX


class SlidingWindowRateLimiter:
    """In-memory sliding-window rate limiter.

    Limitation: Process-local memory does not coordinate limits across multiple
    worker processes/replicas; production multi-worker deployments should back
    this with Redis.
    """

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def check(self, key: str, max_requests: int, window_sec: int) -> Tuple[bool, int, int]:
        now = time.monotonic()
        cutoff = now - window_sec
        with self._lock:
            dq = self._hits[key]
            while dq and dq[0] <= cutoff:
                dq.popleft()
            if len(dq) >= max_requests:
                retry_after = max(1, int(window_sec - (now - dq[0])) + 1)
                return False, 0, retry_after
            dq.append(now)
            remaining = max(0, max_requests - len(dq))
            return True, remaining, 0


rate_limiter = SlidingWindowRateLimiter()


async def rate_limit_middleware(request: Request, call_next):
    path = request.url.path
    if not app_config.RATE_LIMIT_ENABLED or path in ("/", "/api/health"):
        return await call_next(request)

    bucket = "auth" if path.startswith("/api/auth/") or path == "/api/contact" else "api"
    key, max_req = _extract_subject_key(request, bucket)
    window_sec = app_config.RATE_LIMIT_WINDOW_SEC

    allowed, remaining, retry_after = rate_limiter.check(key, max_req, window_sec)
    if not allowed:
        request_id = getattr(request.state, "request_id", "unknown")
        return JSONResponse(
            status_code=429,
            content={
                "error": {
                    "code": "RATE_LIMIT_EXCEEDED",
                    "message": "Too many requests. Please slow down and try again shortly.",
                    "request_id": request_id,
                },
                "detail": "Too many requests. Please slow down and try again shortly.",
            },
            headers={
                "Retry-After": str(retry_after),
                "X-RateLimit-Limit": str(max_req),
                "X-RateLimit-Remaining": "0",
            },
        )

    response = await call_next(request)
    response.headers["X-RateLimit-Limit"] = str(max_req)
    response.headers["X-RateLimit-Remaining"] = str(remaining)
    return response
