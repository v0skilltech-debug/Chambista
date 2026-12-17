from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import models, schemas
from database import get_db
from core.security import (
    get_password_hash, verify_password, create_access_token,
    create_refresh_token, decode_access_token, decode_refresh_token,
    ACCESS_TOKEN_EXPIRE_MINUTES
)
from core.rate_limit import limit_login, limit_register

router = APIRouter()

class RefreshTokenRequest(BaseModel):
    refresh_token: str

from core.auth_deps import get_current_user


@router.get("/me")
def get_me(
    current_user: models.Usuario = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retorna los datos del usuario autenticado (incluyendo ubicación y perfil guardado)."""
    perfil_cli = (
        db.query(models.PerfilCliente)
        .filter(models.PerfilCliente.usuario_id == current_user.id)
        .first()
    )
    perfil_prov = current_user.perfil_prestador
    return {
        "id": current_user.id,
        "nombre": current_user.nombre,
        "email": current_user.email,
        "rol": current_user.rol,
        "apellidos": current_user.apellidos,
        "telefono": current_user.telefono,
        "dni": current_user.dni,
        "departamento": current_user.departamento or (perfil_cli.ciudad if perfil_cli else None) or current_user.ciudad,
        "provincia": current_user.provincia or (perfil_cli.provincia if perfil_cli else None) or current_user.ciudad,
        "ciudad": current_user.ciudad or (perfil_cli.ciudad if perfil_cli else None),
        "distrito_principal": current_user.distrito_principal or (perfil_cli.distrito if perfil_cli else None),
        "zona": perfil_cli.zona if perfil_cli else None,
        "foto_perfil": (
            perfil_prov.foto_perfil
            if perfil_prov and perfil_prov.foto_perfil
            else (perfil_cli.foto_perfil if perfil_cli else None)
        ),
        "ruc": perfil_prov.ruc if perfil_prov else None,
        "razon_social": perfil_prov.razon_social if perfil_prov else None,
        "oficio_principal": perfil_prov.oficio_principal if perfil_prov else None,
        "servicios": perfil_prov.servicios if perfil_prov else None,
        "zonas_atencion": perfil_prov.zonas_atencion if perfil_prov else None,
        "experiencia_anios": perfil_prov.experiencia_anios if perfil_prov else None,
        "descripcion": perfil_prov.descripcion if perfil_prov else None,
        "precio_referencial": perfil_prov.precio_referencial if perfil_prov else None,
        "dias_trabajo": perfil_prov.dias_trabajo if perfil_prov else None,
        "horario_atencion": perfil_prov.horario_atencion if perfil_prov else None,
        "atiende_emergencias": perfil_prov.atiende_emergencias if perfil_prov else None,
    }


@router.post("/register", response_model=schemas.UsuarioResponse, dependencies=[Depends(limit_register)])
def register(user: schemas.UsuarioCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.Usuario).filter(models.Usuario.email == user.email.lower()).first()
    if db_user:
        raise HTTPException(status_code=400, detail="El email ya está registrado")
    
    hashed_password = get_password_hash(user.password)
    db_usuario = models.Usuario(
        nombre=user.nombre,
        email=user.email.lower(),
        telefono=user.telefono,
        rol="cliente",  # Siempre cliente en registro público; proveedor se activa vía /providers/perfil
        dni=user.dni,
        apellidos=user.apellidos,
        ciudad=user.ciudad,
        distrito_principal=user.distrito_principal,
        hashed_password=hashed_password
    )
    db.add(db_usuario)
    db.commit()
    db.refresh(db_usuario)
    return db_usuario





@router.post("/login", response_model=schemas.Token, dependencies=[Depends(limit_login)])
def login(user_data: schemas.UsuarioLogin, db: Session = Depends(get_db)):
    user = db.query(models.Usuario).filter(models.Usuario.email == user_data.email.lower()).first()
    if not user or not verify_password(user_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales incorrectas",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user.email})
    refresh_token = create_refresh_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "rol": user.rol,
        "nombre": user.nombre
    }


@router.post("/refresh", response_model=schemas.Token)
def refresh(data: RefreshTokenRequest, db: Session = Depends(get_db)):
    payload = decode_refresh_token(data.refresh_token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido o expirado"
        )
    email = payload.get("sub")
    if not email:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token inválido"
        )
    user = db.query(models.Usuario).filter(models.Usuario.email == str(email).lower()).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario asociado al token no encontrado"
        )
    
    access_token = create_access_token(data={"sub": user.email})
    refresh_token = create_refresh_token(data={"sub": user.email})
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "rol": user.rol,
        "nombre": user.nombre
    }


@router.get("/check-email", dependencies=[Depends(limit_login)])
def check_email(email: str, db: Session = Depends(get_db)):
    user = db.query(models.Usuario).filter(models.Usuario.email == email.lower()).first()
    return {"exists": user is not None}
