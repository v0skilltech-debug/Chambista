import hashlib
import hmac
import logging
import os
import secrets
from datetime import datetime, timedelta, timezone
from pathlib import Path
from dotenv import load_dotenv
from jose import jwt
from passlib.context import CryptContext

# Carga determinista de .env desde backend/ o la raíz del proyecto
_BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(_BASE_DIR / ".env")
load_dotenv(_BASE_DIR.parent / ".env")

logger = logging.getLogger(__name__)

ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60
REFRESH_TOKEN_EXPIRE_DAYS = 7


def _load_jwt_secrets() -> tuple[str, str]:
    is_prod = (
        os.getenv("ENVIRONMENT", "").strip().lower() in ("production", "prod")
        or bool(os.getenv("RENDER"))
        or bool(os.getenv("RAILWAY_ENVIRONMENT"))
    )

    secret_key = (os.getenv("JWT_SECRET_KEY") or "").strip()
    if len(secret_key) < 32:
        if is_prod:
            raise RuntimeError(
                "JWT_SECRET_KEY debe configurarse con al menos 32 caracteres en producción."
            )
        logger.warning(
            "JWT_SECRET_KEY no está configurada o es menor a 32 caracteres. "
            "Generando clave efímera aleatoria para este proceso de desarrollo."
        )
        secret_key = secrets.token_urlsafe(48)

    refresh_secret = (os.getenv("JWT_REFRESH_SECRET_KEY") or "").strip()
    min_refresh_len = 32 if is_prod else 16
    if len(refresh_secret) < min_refresh_len or refresh_secret == secret_key:
        refresh_secret = hmac.new(
            secret_key.encode("utf-8"),
            b"chambista-refresh-key-v1",
            hashlib.sha256,
        ).hexdigest()

    return secret_key, refresh_secret


SECRET_KEY, REFRESH_SECRET_KEY = _load_jwt_secrets()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password):
    return pwd_context.hash(password)


def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta if expires_delta else timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "type": "access"})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def create_refresh_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta if expires_delta else timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS)
    )
    to_encode.update({"exp": expire, "type": "refresh"})
    return jwt.encode(to_encode, REFRESH_SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "access":
            return None
        return payload
    except jwt.JWTError:
        return None


def decode_refresh_token(token: str):
    try:
        payload = jwt.decode(token, REFRESH_SECRET_KEY, algorithms=[ALGORITHM])
        if payload.get("type") != "refresh":
            return None
        return payload
    except jwt.JWTError:
        return None
