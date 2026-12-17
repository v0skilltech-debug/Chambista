import os
import time
from collections import defaultdict
from fastapi import Request, HTTPException, status
from typing import Dict, List

class InMemoryRateLimiter:
    def __init__(self, requests_limit: int, window_seconds: int):
        self.requests_limit = requests_limit
        self.window_seconds = window_seconds
        # key -> list of timestamps
        self.history: Dict[str, List[float]] = defaultdict(list)

    def is_rate_limited(self, key: str) -> bool:
        now = time.time()
        # Filter timestamps outside the window
        self.history[key] = [t for t in self.history[key] if now - t < self.window_seconds]
        
        if len(self.history[key]) >= self.requests_limit:
            return True
            
        self.history[key].append(now)
        return False

_TRUSTED_PROXIES = {
    p.strip()
    for p in os.getenv("TRUSTED_PROXIES", "127.0.0.1,::1").split(",")
    if p.strip()
}


def get_client_ip(request: Request) -> str:
    """Extrae la IP real del cliente solo confiando en cabeceras de proxy si proviene de un proxy de confianza."""
    peer_ip = request.client.host if request.client else "unknown"
    if peer_ip in _TRUSTED_PROXIES or "*" in _TRUSTED_PROXIES:
        forwarded_for = request.headers.get("x-forwarded-for")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()
        real_ip = request.headers.get("x-real-ip")
        if real_ip:
            return real_ip.strip()
    return peer_ip

# Límites razonables de producción para evitar bloqueos accidentales a usuarios legítimos
login_limiter = InMemoryRateLimiter(requests_limit=30, window_seconds=60)
register_limiter = InMemoryRateLimiter(requests_limit=25, window_seconds=60)
ai_minute_limiter = InMemoryRateLimiter(
    requests_limit=int(os.getenv("AI_RATE_LIMIT_PER_MIN", "20")),
    window_seconds=60,
)
ai_hour_limiter = InMemoryRateLimiter(
    requests_limit=int(os.getenv("AI_RATE_LIMIT_PER_HOUR", "150")),
    window_seconds=3600,
)


def reset_ai_rate_limits() -> None:
    """Limpia los contadores en memoria del rate limiter de IA (uso en pruebas)."""
    ai_minute_limiter.history.clear()
    ai_hour_limiter.history.clear()


async def limit_login(request: Request):
    client_ip = get_client_ip(request)
    if login_limiter.is_rate_limited(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Demasiados intentos de inicio de sesión. Por favor intenta de nuevo en un momento."
        )

async def limit_register(request: Request):
    client_ip = get_client_ip(request)
    if register_limiter.is_rate_limited(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Demasiados intentos de registro. Por favor intenta de nuevo en un minuto."
        )


async def limit_ai(request: Request):
    client_ip = get_client_ip(request)
    if ai_minute_limiter.is_rate_limited(client_ip) or ai_hour_limiter.is_rate_limited(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Has superado el límite de consultas a la IA. Intenta nuevamente en un minuto."
        )
