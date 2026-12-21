"""Structured error envelopes and global exception handlers without stack-trace/DB leaks."""

import logging
import uuid
from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

logger = logging.getLogger("breachwyre.security")

STATUS_TO_CODE = {
    400: "BAD_REQUEST",
    401: "UNAUTHORIZED",
    403: "FORBIDDEN",
    404: "NOT_FOUND",
    409: "CONFLICT",
    413: "PAYLOAD_TOO_LARGE",
    422: "VALIDATION_ERROR",
    429: "RATE_LIMIT_EXCEEDED",
    500: "INTERNAL_ERROR",
}


def build_error_payload(code: str, message: str, request_id: str, details: list | None = None) -> dict:
    err: dict = {
        "code": code,
        "message": message,
        "request_id": request_id,
    }
    if details is not None:
        err["details"] = details
    return {"error": err, "detail": message}


def register_exception_handlers(app: FastAPI) -> None:
    @app.middleware("http")
    async def attach_request_id(request: Request, call_next):
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = request_id
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        return response

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        code = STATUS_TO_CODE.get(exc.status_code, f"HTTP_{exc.status_code}")
        message = str(exc.detail) if exc.status_code < 500 else "An internal server error occurred."
        return JSONResponse(
            status_code=exc.status_code,
            content=build_error_payload(code, message, request_id),
            headers=getattr(exc, "headers", None),
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(request: Request, exc: RequestValidationError):
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        safe_details = [
            {
                "field": ".".join(str(p) for p in err.get("loc", []) if p != "body"),
                "message": err.get("msg", "Invalid value"),
            }
            for err in exc.errors()
        ]
        summary = safe_details[0]["message"] if safe_details else "Request validation failed."
        return JSONResponse(
            status_code=422,
            content=build_error_payload("VALIDATION_ERROR", summary, request_id, details=safe_details),
        )

    @app.exception_handler(SQLAlchemyError)
    async def sqlalchemy_exception_handler(request: Request, exc: SQLAlchemyError):
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        logger.exception("Database error [request_id=%s]: %s", request_id, type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content=build_error_payload("DATABASE_ERROR", "A database error occurred.", request_id),
        )

    @app.exception_handler(Exception)
    async def unhandled_exception_handler(request: Request, exc: Exception):
        request_id = getattr(request.state, "request_id", str(uuid.uuid4()))
        logger.exception("Unhandled error [request_id=%s]: %s", request_id, type(exc).__name__)
        return JSONResponse(
            status_code=500,
            content=build_error_payload("INTERNAL_ERROR", "An unexpected internal error occurred.", request_id),
        )
