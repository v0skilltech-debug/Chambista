from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from database import get_db
from core.auth_deps import get_current_user
import models
import schemas

router = APIRouter()


@router.post("", response_model=schemas.ReviewResponse, status_code=status.HTTP_201_CREATED, include_in_schema=False)
@router.post("/", response_model=schemas.ReviewResponse, status_code=status.HTTP_201_CREATED)
def create_review(
    review: schemas.ReviewCreate,
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user),
):
    if review.cliente_id is not None and review.cliente_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No autorizado para publicar una reseña en nombre de otro cliente.",
        )

    booking = db.query(models.Booking).filter(models.Booking.id == review.booking_id).first()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reserva no encontrada.")

    if booking.cliente_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo el cliente de esta reserva puede publicar una reseña.",
        )

    if booking.provider_id != review.provider_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="El proveedor indicado no corresponde a la reserva.",
        )

    if (booking.estado or "").strip().lower() != "completada":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Solo puedes calificar una reserva completada.",
        )

    existing_review = db.query(models.Review).filter(models.Review.booking_id == review.booking_id).first()
    if existing_review:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Esta reserva ya cuenta con una reseña registrada.",
        )

    # 1. Crear la reseña usando siempre el usuario autenticado
    db_review = models.Review(
        booking_id=review.booking_id,
        provider_id=booking.provider_id,
        cliente_id=current_user.id,
        rating=review.rating,
        texto=review.texto,
    )
    db.add(db_review)
    db.commit()
    db.refresh(db_review)

    # 2. Notificar al proveedor
    db_notif = models.Notification(
        user_id=booking.provider_id,
        tipo="calificacion",
        titulo="Has recibido una nueva calificación",
        contenido=f"Te han calificado con {review.rating} estrellas.",
    )
    db.add(db_notif)
    db.commit()

    return db_review


@router.get("/provider/{provider_id}", response_model=list[schemas.ReviewResponse])
def get_provider_reviews(provider_id: int, db: Session = Depends(get_db)):
    return db.query(models.Review).filter(models.Review.provider_id == provider_id).all()
