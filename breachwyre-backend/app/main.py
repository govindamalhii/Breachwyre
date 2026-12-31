"""Breachwyre FastAPI application factory."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import ALLOWED_ORIGINS, APP_TITLE, APP_VERSION, UPLOAD_DIR
from app.core.errors import register_exception_handlers
from app.core.rate_limit import rate_limit_middleware
from app.models.database import init_database
from app.routers import auth, awareness, cases, chat, guide, public, scopes, team


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_database()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title=APP_TITLE, version=APP_VERSION, lifespan=lifespan)

    register_exception_handlers(app)
    app.middleware("http")(rate_limit_middleware)

    @app.middleware("http")
    async def add_security_headers(request, call_next):
        response = await call_next(request)
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-XSS-Protection"] = "1; mode=block"
        return response

    app.add_middleware(
        CORSMiddleware,
        allow_origins=ALLOWED_ORIGINS,
        allow_origin_regex=r"https://breachwyre[a-zA-Z0-9-]*\.vercel\.app",
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Threat-Feed-Status", "X-Request-ID", "Retry-After"],
    )

    # Public static mount only for non-sensitive team avatars; evidence objects live in isolated EVIDENCE_STORAGE_DIR.
    app.mount("/api/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

    app.include_router(public.router)
    app.include_router(auth.router)
    app.include_router(scopes.router)
    app.include_router(cases.router)
    app.include_router(team.router)
    app.include_router(awareness.router)
    app.include_router(guide.router)
    app.include_router(chat.router)

    return app


app = create_app()
