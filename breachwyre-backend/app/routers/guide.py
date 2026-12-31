"""Multilingual Web & Mobile Guide Assistant routes."""

from typing import Optional
from fastapi import APIRouter

from app.schemas.schemas import GuideAskRequest
from app.services.guide_ai import (
    DEFAULT_SUGGESTIONS,
    SUPPORTED_LANGUAGES,
    answer_guide_question,
)

router = APIRouter(prefix="/api/guide", tags=["Guide Assistant"])


@router.get("/meta")
def get_guide_meta(language: Optional[str] = "en"):
    lang = language if language in SUPPORTED_LANGUAGES else "en"
    return {
        "supported_languages": [
            {"code": code, "label": info["label"], "dir": info["dir"]}
            for code, info in SUPPORTED_LANGUAGES.items()
        ],
        "active_language": lang,
        "suggestions": DEFAULT_SUGGESTIONS[lang],
    }


@router.post("/ask")
def ask_guide_assistant(req: GuideAskRequest):
    return answer_guide_question(req.question, req.language)
