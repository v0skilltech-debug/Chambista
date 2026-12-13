import logging
from typing import Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from core.rate_limit import limit_ai
from services import ai_service

logger = logging.getLogger(__name__)
router = APIRouter()


class HistoryTurn(BaseModel):
    role: Literal["user", "assistant"]
    text: str = Field(..., min_length=1, max_length=500)


class AIRequest(BaseModel):
    text: str = Field(default="", max_length=1200)
    image_base64: Optional[str] = Field(default=None, max_length=6_000_000)
    history: Optional[list[HistoryTurn]] = Field(default=None, max_length=6)

    @model_validator(mode="after")
    def validate_payload(self):
        clean_text = (self.text or "").strip()
        clean_image = (self.image_base64 or "").strip() if self.image_base64 else ""
        if not clean_text and not clean_image:
            raise ValueError("Debes describir tu problema o adjuntar una imagen.")
        self.text = clean_text
        if clean_image:
            self.image_base64 = ai_service.validate_and_normalize_image(clean_image)
        else:
            self.image_base64 = None
        return self


@router.post("/analyze", dependencies=[Depends(limit_ai)])
def analyze_problem(request: AIRequest):
    try:
        history_dicts = [turn.model_dump() for turn in request.history] if request.history else None
        result = ai_service.analyze_issue(
            request.text,
            request.image_base64,
            history=history_dicts,
        )
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception:
        logger.exception("Error interno en /api/ai/analyze")
        raise HTTPException(
            status_code=500,
            detail="No se pudo procesar tu consulta en este momento. Intenta nuevamente.",
        )
