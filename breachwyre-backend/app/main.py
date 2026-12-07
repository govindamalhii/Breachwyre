"""Breachwyre FastAPI application factory."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import ALLOWED_ORIGINS, APP_TITLE, APP_VERSION, UPLOAD_DIR
from app.models.database import run_migrations, seed_core_team
from app.routers import auth, awareness, cases, chat, public, team


@asynccontextmanager
async def lifespan(_app: FastAPI):
    run_migrations()
    seed_core_team()
    yield


def create_app() -> FastAPI:
    app = FastAPI(title=APP_TITLE, version=APP_VERSION, lifespan=lifespan)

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
    )

    app.mount("/api/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

    app.include_router(public.router)
    app.include_router(auth.router)
    app.include_router(cases.router)
    app.include_router(team.router)
    app.include_router(awareness.router)
    app.include_router(chat.router)

    return app


app = create_app()
