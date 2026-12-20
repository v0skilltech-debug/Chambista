from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from typing import Optional
from pydantic import BaseModel
from core.auth_deps import get_current_user

router = APIRouter()


class ProviderBlockCreate(BaseModel):
    titulo: str
    fecha: Optional[str] = None
    hora: Optional[str] = None
    rango: Optional[str] = None
    tipo: str = "bloqueo"


class PerfilProviderUpdate(BaseModel):
    usuario_id: Optional[int] = None
    nombres: Optional[str] = None
    apellidos: Optional[str] = None
    dni: Optional[str] = None
    ruc: Optional[str] = None
    razon_social: Optional[str] = None
    telefono: Optional[str] = None
    departamento: Optional[str] = None
    provincia: Optional[str] = None
    distrito: Optional[str] = None
    oficio_principal: Optional[str] = None
    servicios: Optional[str] = None
    experiencia_anios: Optional[str] = None
    zonas_atencion: Optional[str] = None
    dias_trabajo: Optional[str] = None
    horario_atencion: Optional[str] = None
    atiende_emergencias: Optional[bool] = False
    descripcion: Optional[str] = None
    foto_perfil: Optional[str] = None
    fotos_trabajos: Optional[str] = None
    tipo_cobro: Optional[str] = None
    precio_referencial: Optional[str] = None


@router.post("/perfil")
def create_or_update_perfil(
    data: PerfilProviderUpdate,
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Crea o actualiza el PerfilPrestador del usuario autenticado.
    Usable desde el onboarding wizard al finalizar.
    """
    # Actualizar rol a trabajador si era cliente
    if current_user.rol == "cliente":
        current_user.rol = "trabajador"

    # Actualizar datos de usuario
    if data.nombres is not None: current_user.nombre = data.nombres
    if data.apellidos is not None: current_user.apellidos = data.apellidos
    if data.dni is not None: current_user.dni = data.dni
    if data.telefono is not None: current_user.telefono = data.telefono
    if data.departamento is not None: current_user.departamento = data.departamento
    if data.provincia is not None: current_user.provincia = data.provincia
    if data.distrito is not None: current_user.distrito_principal = data.distrito

    # Buscar perfil existente
    perfil = db.query(models.PerfilPrestador).filter(
        models.PerfilPrestador.usuario_id == current_user.id
    ).first()

    if perfil:
        # Update
        if data.oficio_principal is not None: perfil.oficio_principal = data.oficio_principal
        if data.servicios is not None: perfil.servicios = data.servicios
        if data.experiencia_anios is not None: perfil.experiencia_anios = data.experiencia_anios
        if data.zonas_atencion is not None: perfil.zonas_atencion = data.zonas_atencion
        if data.dias_trabajo is not None: perfil.dias_trabajo = data.dias_trabajo
        if data.horario_atencion is not None: perfil.horario_atencion = data.horario_atencion
        if data.atiende_emergencias is not None: perfil.atiende_emergencias = data.atiende_emergencias
        if data.descripcion is not None: perfil.descripcion = data.descripcion
        if data.foto_perfil is not None: perfil.foto_perfil = data.foto_perfil
        if data.fotos_trabajos is not None: perfil.fotos_trabajos = data.fotos_trabajos
        if data.tipo_cobro is not None: perfil.tipo_cobro = data.tipo_cobro
        if data.precio_referencial is not None: perfil.precio_referencial = data.precio_referencial
        if data.ruc is not None: 
            perfil.ruc = data.ruc
            perfil.tiene_ruc = True
        if data.razon_social is not None: perfil.razon_social = data.razon_social
    else:
        # Create
        perfil = models.PerfilPrestador(
            usuario_id=current_user.id,
            oficio_principal=data.oficio_principal,
            servicios=data.servicios,
            experiencia_anios=data.experiencia_anios,
            zonas_atencion=data.zonas_atencion,
            dias_trabajo=data.dias_trabajo,
            horario_atencion=data.horario_atencion,
            atiende_emergencias=data.atiende_emergencias,
            descripcion=data.descripcion,
            foto_perfil=data.foto_perfil,
            fotos_trabajos=data.fotos_trabajos,
            tipo_cobro=data.tipo_cobro,
            precio_referencial=data.precio_referencial,
            ruc=data.ruc,
            tiene_ruc=True if data.ruc else False,
            razon_social=data.razon_social
        )
        db.add(perfil)

    db.commit()
    db.refresh(perfil)
    db.refresh(current_user)

    return {
        "message": "Perfil guardado exitosamente",
        "perfil_id": perfil.id,
        "rol": current_user.rol
    }





@router.get("", include_in_schema=False)
@router.get("/")
def list_providers(limit: int = 20, db: Session = Depends(get_db)):
    """Lista proveedores con su perfil y rating promedio en una sola consulta optimizada."""
    from sqlalchemy import func

    subq = db.query(
        models.Review.provider_id,
        func.avg(models.Review.rating).label("avg_rating"),
        func.count(models.Review.id).label("reviews_count"),
    ).group_by(models.Review.provider_id).subquery()

    rows = db.query(
        models.Usuario.id,
        models.Usuario.nombre,
        models.Usuario.apellidos,
        models.PerfilPrestador.oficio_principal,
        models.PerfilPrestador.zonas_atencion,
        models.PerfilPrestador.foto_perfil,
        models.PerfilPrestador.precio_referencial,
        models.PerfilPrestador.descripcion,
        func.coalesce(subq.c.avg_rating, 0.0).label("rating"),
        func.coalesce(subq.c.reviews_count, 0).label("reviews_count"),
    ).join(
        models.PerfilPrestador,
        models.Usuario.id == models.PerfilPrestador.usuario_id
    ).outerjoin(
        subq,
        models.Usuario.id == subq.c.provider_id
    ).filter(
        models.Usuario.rol.in_(["trabajador", "independiente", "empresa", "proveedor"])
    ).order_by(
        func.coalesce(subq.c.avg_rating, 0.0).desc(),
        func.coalesce(subq.c.reviews_count, 0).desc(),
        models.Usuario.id.asc(),
    ).limit(limit).all()

    results = []
    for r in rows:
        precio_desde = 50
        if r.precio_referencial:
            digits = "".join(c for c in str(r.precio_referencial) if c.isdigit())
            if digits:
                try:
                    precio_desde = int(digits)
                except ValueError:
                    pass
        full_name = f"{r.nombre} {r.apellidos or ''}".strip()
        results.append({
            "id": r.id,
            "nombre": full_name,
            "oficio_principal": r.oficio_principal,
            "zonas_atencion": r.zonas_atencion,
            "rating": round(float(r.rating), 1),
            "reviews": int(r.reviews_count or 0),
            "precio_desde": precio_desde,
            "descripcion": r.descripcion,
            "foto_perfil": r.foto_perfil,
        })
    return results


@router.get("/{provider_id}/availability")
def get_provider_availability(
    provider_id: int,
    fecha: Optional[str] = None,
    db: Session = Depends(get_db),
):
    """Retorna horas ocupadas por reservas activas y bloqueos manuales del técnico para una fecha."""
    blocked_hours: set[str] = set()

    blocks_q = db.query(models.ProviderBlock).filter(models.ProviderBlock.provider_id == provider_id)
    for b in blocks_q.all():
        if b.hora and (not b.fecha or not fecha or b.fecha == fecha):
            blocked_hours.add(b.hora[:5])

    if fecha:
        active_bookings = db.query(models.Booking).filter(
            models.Booking.provider_id == provider_id,
            models.Booking.fecha == fecha,
            models.Booking.estado.in_(["nueva", "pendiente", "programada", "en camino", "iniciado"]),
        ).all()
        for bk in active_bookings:
            if bk.hora:
                blocked_hours.add(bk.hora[:5])

    return {"provider_id": provider_id, "fecha": fecha, "blocked_hours": sorted(blocked_hours)}


@router.get("/me/blocks")
def list_my_blocks(
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    blocks = (
        db.query(models.ProviderBlock)
        .filter(models.ProviderBlock.provider_id == current_user.id)
        .order_by(models.ProviderBlock.created_at.desc())
        .all()
    )
    return [
        {
            "id": b.id,
            "titulo": b.titulo,
            "fecha": b.fecha,
            "hora": b.hora,
            "rango": b.rango or (f"{b.fecha or 'Diario'} {b.hora or ''}".strip()),
            "tipo": b.tipo,
        }
        for b in blocks
    ]


@router.post("/me/blocks", status_code=status.HTTP_201_CREATED)
def create_my_block(
    payload: ProviderBlockCreate,
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tipo_clean = payload.tipo if payload.tipo in ("bloqueo", "vacaciones") else "bloqueo"
    if payload.hora and not payload.fecha:
        existing = db.query(models.ProviderBlock).filter(
            models.ProviderBlock.provider_id == current_user.id,
            models.ProviderBlock.hora == payload.hora[:5],
            models.ProviderBlock.fecha.is_(None),
        ).first()
        if existing:
            return {
                "id": existing.id,
                "titulo": existing.titulo,
                "fecha": existing.fecha,
                "hora": existing.hora,
                "rango": existing.rango or existing.hora,
                "tipo": existing.tipo,
            }

    block = models.ProviderBlock(
        provider_id=current_user.id,
        titulo=payload.titulo.strip()[:80] or "Bloqueo manual",
        fecha=payload.fecha,
        hora=payload.hora[:5] if payload.hora else None,
        rango=(payload.rango or "").strip()[:80] or None,
        tipo=tipo_clean,
    )
    db.add(block)
    db.commit()
    db.refresh(block)
    return {
        "id": block.id,
        "titulo": block.titulo,
        "fecha": block.fecha,
        "hora": block.hora,
        "rango": block.rango or (f"{block.fecha or 'Diario'} {block.hora or ''}".strip()),
        "tipo": block.tipo,
    }


@router.delete("/me/blocks/{block_id}")
def delete_my_block(
    block_id: int,
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    block = db.query(models.ProviderBlock).filter(
        models.ProviderBlock.id == block_id,
        models.ProviderBlock.provider_id == current_user.id,
    ).first()
    if not block:
        raise HTTPException(status_code=404, detail="Bloqueo no encontrado")
    db.delete(block)
    db.commit()
    return {"ok": True}
