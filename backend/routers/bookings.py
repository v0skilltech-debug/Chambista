from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from database import get_db
import models
import schemas
from core.auth_deps import get_current_user

router = APIRouter()

@router.post("", response_model=schemas.BookingResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
@router.post("/", response_model=schemas.BookingResponse, status_code=status.HTTP_201_CREATED)
def create_booking(
    booking: schemas.BookingCreate, 
    db: Session = Depends(get_db), 
    current_user: models.Usuario = Depends(get_current_user)
):
    # IDOR Prevention: cliente_id must match the authenticated user
    if booking.cliente_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="No autorizado para crear una reserva para otro cliente."
        )

    cliente = db.query(models.Usuario).filter(models.Usuario.id == booking.cliente_id).first()
    provider = db.query(models.Usuario).filter(models.Usuario.id == booking.provider_id).first()
    
    if not cliente or not provider:
        raise HTTPException(status_code=404, detail="Cliente o Proveedor no encontrado")

    es_flexible = bool(booking.horario_flexible) or not booking.hora

    if booking.fecha and booking.hora and not es_flexible:
        hora_key = booking.hora.strip()[:5]
        # Verificar bloqueos manuales del técnico
        manual_block = db.query(models.ProviderBlock).filter(
            models.ProviderBlock.provider_id == booking.provider_id,
            models.ProviderBlock.hora == hora_key,
            (models.ProviderBlock.fecha.is_(None)) | (models.ProviderBlock.fecha == booking.fecha),
        ).first()
        if manual_block:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="El técnico bloqueó ese horario. Por favor elige otra hora.",
            )
        # Verificar cruce con reserva activa existente
        clash = db.query(models.Booking).filter(
            models.Booking.provider_id == booking.provider_id,
            models.Booking.fecha == booking.fecha,
            models.Booking.hora == booking.hora,
            models.Booking.estado.in_(["nueva", "pendiente", "programada", "en camino", "iniciado"]),
        ).first()
        if clash:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Ese horario ya está reservado con este técnico. Elige otra hora.",
            )
        
    db_booking = models.Booking(
        cliente_id=booking.cliente_id,
        provider_id=booking.provider_id,
        servicio=booking.servicio,
        fecha=booking.fecha,
        hora=booking.hora if not es_flexible else (booking.hora or "Por coordinar"),
        estado="nueva",
        precio_estimado=booking.precio_estimado,
        direccion=booking.direccion,
        descripcion=booking.descripcion,
        fotos=booking.fotos,
        horario_flexible=es_flexible,
        cotizacion_solicitada=bool(booking.cotizacion_solicitada),
        cotizacion_detalle=booking.cotizacion_detalle,
        cotizacion_monto=booking.cotizacion_monto,
        cotizacion_estado="solicitada" if booking.cotizacion_solicitada else booking.cotizacion_estado,
    )
    db.add(db_booking)
    db.commit()
    db.refresh(db_booking)
    
    # Crear notificación para el proveedor
    db_notif = models.Notification(
        user_id=booking.provider_id,
        tipo="trabajo_nuevo",
        titulo="Nueva solicitud de trabajo",
        contenido=f"Tienes una nueva solicitud para: {booking.servicio}"
    )
    db.add(db_notif)
    db.commit()
    
    return db_booking

@router.get("", response_model=list[schemas.BookingResponse], include_in_schema=False)
@router.get("/", response_model=list[schemas.BookingResponse])
def get_bookings(
    provider_id: int = None, 
    cliente_id: int = None, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    query = db.query(models.Booking)
    
    # IDOR Prevention & filtering: users can only see their own bookings
    if current_user.rol == "cliente":
        # Client can only see their bookings
        query = query.filter(models.Booking.cliente_id == current_user.id)
        if cliente_id and cliente_id != current_user.id:
            raise HTTPException(status_code=403, detail="No autorizado para ver las reservas de otro cliente.")
    elif current_user.rol in ["trabajador", "independiente", "empresa", "proveedor"]:
        # Provider can only see bookings assigned to them
        query = query.filter(models.Booking.provider_id == current_user.id)
        if provider_id and provider_id != current_user.id:
            raise HTTPException(status_code=403, detail="No autorizado para ver las reservas de otro proveedor.")
    else:
        # Fallback security filtering if role is unspecified
        query = query.filter(
            (models.Booking.cliente_id == current_user.id) | 
            (models.Booking.provider_id == current_user.id)
        )
        
    # Additional filters from query parameters if requested and authorized
    if provider_id and current_user.id == provider_id:
        query = query.filter(models.Booking.provider_id == provider_id)
    if cliente_id and current_user.id == cliente_id:
        query = query.filter(models.Booking.cliente_id == cliente_id)
        
    rows = query.order_by(models.Booking.created_at.desc()).all()
    provider_ids = {b.provider_id for b in rows if b.provider_id}
    provider_names: dict[int, str] = {}
    if provider_ids:
        provs = db.query(models.Usuario).filter(models.Usuario.id.in_(provider_ids)).all()
        provider_names = {
            p.id: f"{p.nombre} {p.apellidos or ''}".strip()
            for p in provs
        }

    return [
        schemas.BookingResponse(
            id=b.id,
            cliente_id=b.cliente_id,
            provider_id=b.provider_id,
            provider_nombre=provider_names.get(b.provider_id),
            servicio=b.servicio,
            fecha=b.fecha,
            hora=b.hora,
            estado=b.estado,
            precio_estimado=b.precio_estimado,
            direccion=b.direccion,
            descripcion=b.descripcion,
            fotos=b.fotos,
            horario_flexible=bool(b.horario_flexible),
            cotizacion_solicitada=bool(b.cotizacion_solicitada),
            cotizacion_detalle=b.cotizacion_detalle,
            cotizacion_monto=b.cotizacion_monto,
            cotizacion_estado=b.cotizacion_estado,
        )
        for b in rows
    ]

@router.patch("/{booking_id}", response_model=schemas.BookingResponse)
def update_booking_status(
    booking_id: int, 
    estado: str, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")
        
    # IDOR Prevention: check if booking belongs to the current user (either as client or provider)
    is_client = booking.cliente_id == current_user.id
    is_provider = booking.provider_id == current_user.id
    if not is_client and not is_provider:
        raise HTTPException(status_code=403, detail="No autorizado para modificar esta reserva.")

    # Máquina de estados explícita: evita que un proveedor marque 'completada' por sí mismo
    allowed_transitions: dict[str, dict[str, set[str]]] = {
        "nueva": {
            "programada": {"provider"},
            "rechazada": {"provider"},
            "cancelada": {"client", "provider"},
        },
        "pendiente": {
            "programada": {"provider"},
            "rechazada": {"provider"},
            "cancelada": {"client", "provider"},
        },
        "programada": {
            "en camino": {"provider"},
            "iniciado": {"provider"},
            "completada": {"client"},
            "cancelada": {"client", "provider"},
        },
        "en camino": {
            "iniciado": {"provider"},
            "completada": {"client"},
            "cancelada": {"client", "provider"},
        },
        "iniciado": {
            "pendiente_confirmacion": {"provider"},
            "completada": {"client"},
            "cancelada": {"client", "provider"},
        },
        "pendiente_confirmacion": {
            "completada": {"client"},
        },
    }

    current_state = (booking.estado or "nueva").strip().lower()
    target_state = (estado or "").strip().lower()
    valid_targets = allowed_transitions.get(current_state, {})
    if target_state not in valid_targets:
        raise HTTPException(
            status_code=400,
            detail=f"Transición de estado inválida: '{current_state}' -> '{target_state}'.",
        )

    actor_role = "client" if is_client else "provider"
    if actor_role not in valid_targets[target_state]:
        raise HTTPException(
            status_code=403,
            detail=f"No autorizado para cambiar la reserva a '{target_state}'.",
        )

    booking.estado = target_state
    db.commit()
    db.refresh(booking)
    
    # Notify other party
    other_party_id = booking.cliente_id if current_user.id == booking.provider_id else booking.provider_id
    db_notif = models.Notification(
        user_id=other_party_id,
        tipo="booking_actualizado",
        titulo="Estado de reserva actualizado",
        contenido=f"Tu reserva para '{booking.servicio}' ha sido marcada como: {estado}"
    )
    db.add(db_notif)
    db.commit()
    
    return booking

@router.delete("/{booking_id}")
def delete_booking(
    booking_id: int, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")
        
    # IDOR Prevention: only the owner/client or provider of the booking can delete it
    if booking.cliente_id != current_user.id and booking.provider_id != current_user.id:
        raise HTTPException(status_code=403, detail="No autorizado para eliminar esta reserva.")
        
    db.delete(booking)
    db.commit()
    return {"message": "Reserva eliminada"}


@router.post("/{booking_id}/cotizacion", response_model=schemas.BookingResponse)
def solicitar_cotizacion(
    booking_id: int,
    req: schemas.CotizacionRequest,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user),
):
    """Permite solicitar una cotización si falta algo durante la continuidad del proceso."""
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")

    if booking.cliente_id != current_user.id and booking.provider_id != current_user.id:
        raise HTTPException(status_code=403, detail="No autorizado para solicitar cotización en esta reserva.")

    booking.cotizacion_solicitada = True
    booking.cotizacion_detalle = req.detalle
    booking.cotizacion_estado = "solicitada"
    db.commit()
    db.refresh(booking)
    return booking


@router.put("/{booking_id}/cotizacion", response_model=schemas.BookingResponse)
def responder_cotizacion(
    booking_id: int,
    req: schemas.CotizacionResponseUpdate,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user),
):
    """Permite al proveedor enviar el monto de la cotización solicitada."""
    booking = db.query(models.Booking).filter(models.Booking.id == booking_id).first()
    if not booking:
        raise HTTPException(status_code=404, detail="Reserva no encontrada")

    if booking.provider_id != current_user.id:
        raise HTTPException(status_code=403, detail="Solo el proveedor asignado puede responder la cotización.")

    booking.cotizacion_solicitada = True
    booking.cotizacion_monto = req.monto
    if req.detalle is not None:
        booking.cotizacion_detalle = req.detalle
    booking.cotizacion_estado = req.estado or "enviada"
    booking.precio_estimado = req.monto
    db.add(
        models.Notification(
            user_id=booking.cliente_id,
            tipo="cotizacion_recibida",
            titulo="Nueva cotización recibida",
            contenido=f"El proveedor envió una cotización de S/ {req.monto:.2f} para: {booking.servicio or 'tu servicio'}",
        )
    )
    db.commit()
    db.refresh(booking)
    return booking
