from datetime import datetime, timedelta
import logging
from typing import Any, Literal, Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, model_validator
from sqlalchemy.orm import Session
from core.auth_deps import get_current_user, get_optional_current_user
from core.rate_limit import limit_ai
from database import get_db
import models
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
    fallback_distrito: Optional[str] = Field(default=None, max_length=80)
    fallback_provincia: Optional[str] = Field(default=None, max_length=80)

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


@router.get("/taxonomy")
def get_taxonomy():
    """Retorna la taxonomía oficial unificada de categorías y pasos base."""
    return {"categories": ai_service.get_public_taxonomy()}


RETENTION_DAYS = 60


def _prune_expired_ai_logs(db: Session, user_id: Optional[int] = None) -> None:
    cutoff = datetime.utcnow() - timedelta(days=RETENTION_DAYS)
    q = db.query(models.AIRequestLog).filter(models.AIRequestLog.created_at < cutoff)
    if user_id is not None:
        q = q.filter(models.AIRequestLog.user_id == user_id)
    deleted = q.delete(synchronize_session=False)
    if deleted:
        db.commit()


@router.get("/history")
def get_my_ai_history(
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retorna consultas de diagnóstico recientes (retención automática de 60 días / 2 meses)."""
    _prune_expired_ai_logs(db, user_id=current_user.id)
    now = datetime.utcnow()
    logs = (
        db.query(models.AIRequestLog)
        .filter(models.AIRequestLog.user_id == current_user.id)
        .order_by(models.AIRequestLog.created_at.desc())
        .limit(30)
        .all()
    )
    results = []
    for item in logs:
        created = item.created_at or now
        expires_at = created + timedelta(days=RETENTION_DAYS)
        days_remaining = max(0, (expires_at - now).days)
        results.append({
            "id": item.id,
            "consulta": item.consulta,
            "intent": item.intent,
            "categoria": item.categoria,
            "distrito": item.distrito,
            "urgencia": item.urgencia,
            "created_at": created.isoformat(),
            "expires_at": expires_at.isoformat(),
            "days_remaining": days_remaining,
        })
    return results


@router.delete("/history/{log_id}")
def delete_my_ai_history_item(
    log_id: int,
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Elimina una petición específica del historial del usuario."""
    item = (
        db.query(models.AIRequestLog)
        .filter(models.AIRequestLog.id == log_id, models.AIRequestLog.user_id == current_user.id)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Registro de historial no encontrado")
    db.delete(item)
    db.commit()
    return {"ok": True}


def _build_user_context(current_user: Optional[models.Usuario], db: Session) -> Optional[dict[str, Any]]:
    if not current_user:
        return None
    perfil = (
        db.query(models.PerfilCliente)
        .filter(models.PerfilCliente.usuario_id == current_user.id)
        .first()
    )
    distrito_perfil = (
        (perfil.distrito if perfil and perfil.distrito else None)
        or current_user.distrito_principal
    )
    provincia_perfil = (
        (perfil.provincia if perfil and perfil.provincia else None)
        or current_user.provincia
        or (perfil.ciudad if perfil and perfil.ciudad else None)
        or current_user.ciudad
    )
    _prune_expired_ai_logs(db, user_id=current_user.id)
    past_logs = (
        db.query(models.AIRequestLog)
        .filter(
            models.AIRequestLog.user_id == current_user.id,
            models.AIRequestLog.categoria.isnot(None),
        )
        .order_by(models.AIRequestLog.created_at.desc())
        .limit(6)
        .all()
    )
    past_requests = [
        {
            "categoria": log.categoria,
            "consulta": log.consulta,
            "distrito": log.distrito,
        }
        for log in past_logs
    ]
    return {
        "nombre": current_user.nombre,
        "distrito_perfil": distrito_perfil,
        "provincia_perfil": provincia_perfil,
        "past_requests": past_requests,
    }


@router.post("/analyze", dependencies=[Depends(limit_ai)])
def analyze_problem(
    request: AIRequest,
    current_user: Optional[models.Usuario] = Depends(get_optional_current_user),
    db: Session = Depends(get_db),
):
    try:
        history_dicts = [turn.model_dump() for turn in request.history] if request.history else None
        user_context = _build_user_context(current_user, db)
        if request.fallback_distrito or request.fallback_provincia:
            if user_context is None:
                user_context = {
                    "nombre": None,
                    "distrito_perfil": request.fallback_distrito,
                    "provincia_perfil": request.fallback_provincia,
                    "past_requests": [],
                }
            else:
                if not user_context.get("distrito_perfil") and request.fallback_distrito:
                    user_context["distrito_perfil"] = request.fallback_distrito
                if not user_context.get("provincia_perfil") and request.fallback_provincia:
                    user_context["provincia_perfil"] = request.fallback_provincia
        result = ai_service.analyze_issue(
            request.text,
            request.image_base64,
            history=history_dicts,
            user_context=user_context,
        )
        if current_user and result.get("intent") == "diagnostico" and not result.get("blocked"):
            clean_q = ai_service.sanitize_text(request.text or "Consulta con imagen", max_len=400)
            if clean_q:
                db.add(
                    models.AIRequestLog(
                        user_id=current_user.id,
                        consulta=clean_q,
                        intent=result.get("intent", "diagnostico"),
                        categoria=result.get("categoria"),
                        distrito=result.get("distrito"),
                        urgencia=result.get("urgencia", "media"),
                    )
                )
                db.commit()
        return result
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception:
        logger.exception("Error interno en /api/ai/analyze")
        raise HTTPException(
            status_code=500,
            detail="No se pudo procesar tu consulta en este momento. Intenta nuevamente.",
        )
