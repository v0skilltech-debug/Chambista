from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from database import get_db
import models
from core.auth_deps import get_current_user

router = APIRouter()

# ---- Pydantic schemas ----

class MensajeOut(BaseModel):
    id: int
    remitente: str
    texto: str
    created_at: str

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_custom(cls, msg):
        return cls(
            id=msg.id,
            remitente=msg.remitente,
            texto=msg.texto,
            created_at=msg.created_at.isoformat() if msg.created_at else ""
        )

class ConversacionOut(BaseModel):
    id: int
    cliente_username: str
    prestador_id: str
    prestador_nombre: str
    prestador_categoria: str
    updated_at: Optional[str] = None
    ultimo_mensaje: Optional[str] = None

class ConversacionCreate(BaseModel):
    cliente_username: str
    prestador_id: str
    prestador_nombre: str
    prestador_categoria: str

class MensajeCreate(BaseModel):
    texto: str
    remitente: str  # "cliente" or "prestador"


def _is_conv_client(conv: models.Conversacion, current_user: models.Usuario) -> bool:
    if conv.cliente_id is not None:
        return conv.cliente_id == current_user.id
    # Legacy rows without cliente_id only match unique email (never non-unique nombre)
    return bool(conv.cliente_username and conv.cliente_username.lower() == current_user.email.lower())


def _is_conv_provider(conv: models.Conversacion, current_user: models.Usuario) -> bool:
    return conv.prestador_id == str(current_user.id)


# ---- Endpoints ----

@router.post("/conversaciones", response_model=ConversacionOut)
def crear_o_obtener_conversacion(
    data: ConversacionCreate, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    """Get existing conversation or create a new one."""
    is_provider = (data.prestador_id == str(current_user.id))
    is_client = not is_provider and (
        data.cliente_username == current_user.nombre
        or data.cliente_username.lower() == current_user.email.lower()
    )

    if not is_client and not is_provider:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No autorizado para crear/acceder a esta conversación."
        )

    if is_client:
        conv = db.query(models.Conversacion).filter(
            models.Conversacion.cliente_id == current_user.id,
            models.Conversacion.prestador_id == data.prestador_id,
        ).first()
        if not conv:
            conv = db.query(models.Conversacion).filter(
                models.Conversacion.cliente_id.is_(None),
                models.Conversacion.cliente_username == current_user.email,
                models.Conversacion.prestador_id == data.prestador_id,
            ).first()
            if conv:
                conv.cliente_id = current_user.id
                db.commit()
    else:
        conv = db.query(models.Conversacion).filter(
            models.Conversacion.cliente_username == data.cliente_username,
            models.Conversacion.prestador_id == data.prestador_id,
        ).first()

    if not conv:
        conv = models.Conversacion(
            cliente_id=current_user.id if is_client else None,
            cliente_username=current_user.email if is_client else data.cliente_username,
            prestador_id=data.prestador_id,
            prestador_nombre=data.prestador_nombre,
            prestador_categoria=data.prestador_categoria,
        )
        db.add(conv)
        db.commit()
        db.refresh(conv)

    return ConversacionOut(
        id=conv.id,
        cliente_username=conv.cliente_username,
        prestador_id=conv.prestador_id,
        prestador_nombre=conv.prestador_nombre,
        prestador_categoria=conv.prestador_categoria,
        updated_at=conv.updated_at.isoformat() if conv.updated_at else None,
        ultimo_mensaje=conv.mensajes[-1].texto if conv.mensajes else None
    )


@router.get("/conversaciones/{username}", response_model=List[ConversacionOut])
def listar_conversaciones(
    username: str, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    """List all conversations for a given user."""
    # IDOR Prevention: ensure the requested username belongs to the authenticated user
    if username != current_user.nombre and username.lower() != current_user.email.lower():
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No autorizado para listar conversaciones de otro usuario."
        )

    convs = db.query(models.Conversacion).filter(
        (models.Conversacion.cliente_id == current_user.id)
        | (
            models.Conversacion.cliente_id.is_(None)
            & (models.Conversacion.cliente_username == current_user.email)
        )
    ).order_by(models.Conversacion.updated_at.desc()).all()

    result = []
    for conv in convs:
        result.append(ConversacionOut(
            id=conv.id,
            cliente_username=conv.cliente_username,
            prestador_id=conv.prestador_id,
            prestador_nombre=conv.prestador_nombre,
            prestador_categoria=conv.prestador_categoria,
            updated_at=conv.updated_at.isoformat() if conv.updated_at else None,
            ultimo_mensaje=conv.mensajes[-1].texto if conv.mensajes else None
        ))
    return result

@router.get("/conversaciones/proveedor/{provider_id}", response_model=List[ConversacionOut])
def listar_conversaciones_proveedor(
    provider_id: str, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    """List all conversations for a given provider."""
    # IDOR Prevention: ensure the provider_id matches current_user.id
    if provider_id != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No autorizado para listar conversaciones de otro proveedor."
        )

    convs = db.query(models.Conversacion).filter(
        models.Conversacion.prestador_id == provider_id
    ).order_by(models.Conversacion.updated_at.desc()).all()

    result = []
    for conv in convs:
        result.append(ConversacionOut(
            id=conv.id,
            cliente_username=conv.cliente_username,
            prestador_id=conv.prestador_id,
            prestador_nombre=conv.prestador_nombre,
            prestador_categoria=conv.prestador_categoria,
            updated_at=conv.updated_at.isoformat() if conv.updated_at else None,
            ultimo_mensaje=conv.mensajes[-1].texto if conv.mensajes else None
        ))
    return result


@router.get("/conversaciones/{conv_id}/mensajes")
def obtener_mensajes(
    conv_id: int, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    """Get all messages for a conversation."""
    conv = db.query(models.Conversacion).filter(models.Conversacion.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversación no encontrada")

    # IDOR Prevention: check if authenticated user is part of this conversation
    is_client = _is_conv_client(conv, current_user)
    is_provider = _is_conv_provider(conv, current_user)
    if not is_client and not is_provider:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No autorizado para ver mensajes de esta conversación."
        )

    return [
        {
            "id": m.id,
            "remitente": m.remitente,
            "texto": m.texto,
            "created_at": m.created_at.isoformat() if m.created_at else ""
        }
        for m in conv.mensajes
    ]


@router.post("/conversaciones/{conv_id}/mensajes")
def enviar_mensaje(
    conv_id: int, 
    data: MensajeCreate, 
    db: Session = Depends(get_db),
    current_user: models.Usuario = Depends(get_current_user)
):
    """Send a message in a conversation."""
    conv = db.query(models.Conversacion).filter(models.Conversacion.id == conv_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversación no encontrada")

    # IDOR Prevention: check if authenticated user is part of this conversation
    is_client = _is_conv_client(conv, current_user)
    is_provider = _is_conv_provider(conv, current_user)
    if not is_client and not is_provider:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="No autorizado para enviar mensajes en esta conversación."
        )

    # Derivar remitente en el servidor (evita suplantación de identidad en el chat)
    server_remitente = "prestador" if (is_provider and not is_client) else "cliente"

    msg = models.Mensaje(
        conversacion_id=conv_id,
        remitente=server_remitente,
        texto=data.texto,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    
    # Update conversation updated_at
    conv.updated_at = msg.created_at
    db.commit()
    
    # Send notification to the other party
    other_party_id = int(conv.prestador_id) if (is_client and str(conv.prestador_id).isdigit()) else None
    if not is_client:
        # Find client user ID
        client_user = db.query(models.Usuario).filter(
            (models.Usuario.nombre == conv.cliente_username) | 
            (models.Usuario.email == conv.cliente_username)
        ).first()
        if client_user:
            other_party_id = client_user.id
            
    if other_party_id:
        db_notif = models.Notification(
            user_id=other_party_id,
            tipo="mensaje_nuevo",
            titulo="Nuevo mensaje",
            contenido=f"Has recibido un mensaje: {data.texto[:50]}..."
        )
        db.add(db_notif)
        db.commit()

    return {"id": msg.id, "remitente": msg.remitente, "texto": msg.texto}
