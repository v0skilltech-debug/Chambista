from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base
from migrate_db import run_migration
from seed_initial_providers import ensure_initial_providers
from routers import auth, ai, conversations, clientes, providers, search, bookings, reviews, payments, notifications, dashboard

run_migration()
ensure_initial_providers()

app = FastAPI(title="Chambista API Modular", redirect_slashes=False)

import logging
import os

# Determinar los orígenes permitidos: localhost, FRONTEND_URL y CORS_ORIGINS (separados por coma)
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000").strip()
extra_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]
raw_origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:8000",
    FRONTEND_URL,
    *extra_origins,
]
allowed_origins = list(dict.fromkeys(o for o in raw_origins if o and o != "*"))

DEFAULT_CORS_REGEX = r"^https://([a-z0-9-]+--)?chambista(?:-[a-z0-9-]+)?\.netlify\.app$"
_raw_cors_regex = os.getenv("CORS_ORIGIN_REGEX")
if _raw_cors_regex is None:
    cors_origin_regex = DEFAULT_CORS_REGEX
elif _raw_cors_regex.strip().lower() in ("", "none"):
    cors_origin_regex = None
elif _raw_cors_regex.strip() in (r".*", r"https://.*\.netlify\.app", r"^https://.*\.netlify\.app$"):
    logging.getLogger(__name__).warning(
        "CORS_ORIGIN_REGEX demasiado permisivo (%s); aplicando patrón seguro de Chambista.",
        _raw_cors_regex,
    )
    cors_origin_regex = DEFAULT_CORS_REGEX
else:
    cors_origin_regex = _raw_cors_regex.strip()

from core.security_middleware import SecurityHeadersMiddleware

app.add_middleware(SecurityHeadersMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=cors_origin_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(providers.router, prefix="/api/providers", tags=["providers"])
app.include_router(clientes.router, prefix="/api/clientes", tags=["clientes"])
app.include_router(search.router, prefix="/api/search", tags=["search"])
app.include_router(bookings.router, prefix="/api/bookings", tags=["bookings"])
app.include_router(conversations.router, prefix="/api/chat", tags=["chat"])
app.include_router(reviews.router, prefix="/api/reviews", tags=["reviews"])
app.include_router(payments.router, prefix="/api/payments", tags=["payments"])
app.include_router(notifications.router, prefix="/api/notifications", tags=["notifications"])
app.include_router(ai.router, prefix="/api/ai", tags=["ai"])

app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])

@app.get("/")
def read_root():
    return {"message": "Welcome to Chambista API Modular"}
