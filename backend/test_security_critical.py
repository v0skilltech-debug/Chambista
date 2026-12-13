# -*- coding: utf-8 -*-
"""
Suite de pruebas para los hallazgos críticos de seguridad:
1. Reseñas: autenticación, IDOR, validación de reserva completada, duplicados y rango de rating.
2. Notificaciones: autenticación obligatoria y bloqueo total de IDOR en lectura y escritura.
3. JWT: eliminación de secreto hardcodeado, rechazo de tokens forjados, bloqueo en producción sin JWT_SECRET_KEY.
4. CORS: restricción de CORS_ORIGIN_REGEX con credenciales a subdominios de Chambista.

Uso:
  backend\\venv\\Scripts\\python.exe backend\\test_security_critical.py
"""

import os
import sys
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import patch

from jose import jwt

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from database import SessionLocal  # noqa: E402
from main import app  # noqa: E402
from core import security  # noqa: E402
import models  # noqa: E402

client = TestClient(app)


class Runner:
    def __init__(self):
        self.passed = 0
        self.failed = 0
        self.failures: list[str] = []

    def check(self, group: str, name: str, cond: bool, info: str = ""):
        if cond:
            self.passed += 1
            print(f"[PASS] [{group}] {name} :: {info}", flush=True)
        else:
            self.failed += 1
            msg = f"[{group}] {name} :: {info}"
            self.failures.append(msg)
            print(f"[FAIL] {msg}", flush=True)


def run_suite():
    r = Runner()
    db = SessionLocal()
    tag = uuid.uuid4().hex[:8]

    created_user_ids: list[int] = []
    created_booking_ids: list[int] = []
    created_review_ids: list[int] = []
    created_notif_ids: list[int] = []

    try:
        # Crear usuarios temporales (cliente A, cliente B/víctima, proveedor P)
        pwd_hash = security.get_password_hash("StrongPass123!")
        client_a = models.Usuario(
            nombre="ClienteA",
            email=f"sec_client_a_{tag}@chambista.pe",
            rol="cliente",
            activo=True,
            hashed_password=pwd_hash,
        )
        client_b = models.Usuario(
            nombre="ClienteB",
            email=f"sec_client_b_{tag}@chambista.pe",
            rol="cliente",
            activo=True,
            hashed_password=pwd_hash,
        )
        provider_p = models.Usuario(
            nombre="ProveedorP",
            email=f"sec_provider_p_{tag}@chambista.pe",
            rol="trabajador",
            activo=True,
            hashed_password=pwd_hash,
        )
        db.add_all([client_a, client_b, provider_p])
        db.commit()
        db.refresh(client_a)
        db.refresh(client_b)
        db.refresh(provider_p)
        created_user_ids.extend([client_a.id, client_b.id, provider_p.id])

        token_a = security.create_access_token({"sub": client_a.email})
        token_b = security.create_access_token({"sub": client_b.email})
        hdr_a = {"Authorization": f"Bearer {token_a}"}
        hdr_b = {"Authorization": f"Bearer {token_b}"}

        # Reservas temporales para pruebas de reseñas (IDs por encima del seed)
        from sqlalchemy import func as sa_func
        max_b = db.query(sa_func.max(models.Booking.id)).scalar() or 0
        max_rb = db.query(sa_func.max(models.Review.booking_id)).scalar() or 0
        base_bid = max(max_b, max_rb, 1000) + 1

        booking_completed = models.Booking(
            id=base_bid,
            cliente_id=client_a.id,
            provider_id=provider_p.id,
            servicio="Gasfitería test",
            estado="completada",
        )
        booking_pending = models.Booking(
            id=base_bid + 1,
            cliente_id=client_a.id,
            provider_id=provider_p.id,
            servicio="Electricidad test",
            estado="nueva",
        )
        booking_b = models.Booking(
            id=base_bid + 2,
            cliente_id=client_b.id,
            provider_id=provider_p.id,
            servicio="Cerrajería test",
            estado="completada",
        )
        db.add_all([booking_completed, booking_pending, booking_b])
        db.commit()
        db.refresh(booking_completed)
        db.refresh(booking_pending)
        db.refresh(booking_b)
        created_booking_ids.extend([booking_completed.id, booking_pending.id, booking_b.id])

        # Notificaciones temporales
        notif_a = models.Notification(
            user_id=client_a.id,
            tipo="sistema",
            titulo="Notif A",
            contenido="Privada A",
            read=False,
        )
        notif_b = models.Notification(
            user_id=client_b.id,
            tipo="sistema",
            titulo="Notif B",
            contenido="Privada B",
            read=False,
        )
        db.add_all([notif_a, notif_b])
        db.commit()
        db.refresh(notif_a)
        db.refresh(notif_b)
        created_notif_ids.extend([notif_a.id, notif_b.id])

        # ── 1. RESEÑAS ────────────────────────────────────────────────────────
        res = client.post("/api/reviews/", json={
            "booking_id": booking_completed.id,
            "provider_id": provider_p.id,
            "cliente_id": client_a.id,
            "rating": 5.0,
            "texto": "Sin auth",
        })
        r.check("REVIEWS", "Unauthenticated POST /api/reviews/ returns 401", res.status_code == 401, f"status={res.status_code}")

        res = client.post("/api/reviews/", headers=hdr_a, json={
            "booking_id": booking_completed.id,
            "provider_id": provider_p.id,
            "cliente_id": client_b.id,
            "rating": 5.0,
            "texto": "Suplantación",
        })
        r.check("REVIEWS", "Impersonating another cliente_id returns 403", res.status_code == 403, f"status={res.status_code}")

        for bad_rating in (0.0, 5.5, 9999.0, -5.0):
            res = client.post("/api/reviews/", headers=hdr_a, json={
                "booking_id": booking_completed.id,
                "provider_id": provider_p.id,
                "rating": bad_rating,
            })
            r.check("REVIEWS", f"Out-of-range rating ({bad_rating}) returns 422", res.status_code == 422, f"status={res.status_code}")

        res = client.post("/api/reviews/", headers=hdr_a, json={
            "booking_id": 99999999,
            "provider_id": provider_p.id,
            "rating": 4.0,
        })
        r.check("REVIEWS", "Nonexistent booking returns 404", res.status_code == 404, f"status={res.status_code}")

        res = client.post("/api/reviews/", headers=hdr_a, json={
            "booking_id": booking_b.id,
            "provider_id": provider_p.id,
            "rating": 4.0,
        })
        r.check("REVIEWS", "Reviewing another user's booking returns 403", res.status_code == 403, f"status={res.status_code}")

        res = client.post("/api/reviews/", headers=hdr_a, json={
            "booking_id": booking_pending.id,
            "provider_id": provider_p.id,
            "rating": 4.0,
        })
        r.check("REVIEWS", "Reviewing non-completed booking returns 400", res.status_code == 400, f"status={res.status_code}")

        res = client.post("/api/reviews/", headers=hdr_a, json={
            "booking_id": booking_completed.id,
            "provider_id": client_b.id,
            "rating": 4.0,
        })
        r.check("REVIEWS", "Mismatched provider_id returns 400", res.status_code == 400, f"status={res.status_code}")

        res = client.post("/api/reviews/", headers=hdr_a, json={
            "booking_id": booking_completed.id,
            "provider_id": provider_p.id,
            "rating": 4.5,
            "texto": "Excelente servicio",
        })
        ok_created = res.status_code == 201 and res.json().get("cliente_id") == client_a.id
        if res.status_code == 201:
            created_review_ids.append(res.json()["id"])
        r.check("REVIEWS", "Valid completed booking review succeeds (201)", ok_created, f"status={res.status_code}")

        res_dup = client.post("/api/reviews/", headers=hdr_a, json={
            "booking_id": booking_completed.id,
            "provider_id": provider_p.id,
            "rating": 5.0,
        })
        r.check("REVIEWS", "Duplicate review for same booking returns 409", res_dup.status_code == 409, f"status={res_dup.status_code}")

        # ── 2. NOTIFICACIONES ─────────────────────────────────────────────────
        res = client.get(f"/api/notifications/?user_id={client_b.id}")
        r.check("NOTIFS", "Unauthenticated GET /notifications/?user_id returns 401", res.status_code == 401, f"status={res.status_code}")

        res = client.get(f"/api/notifications/?user_id={client_b.id}", headers=hdr_a)
        r.check("NOTIFS", "IDOR GET /notifications/?user_id=<other> returns 403", res.status_code == 403, f"status={res.status_code}")

        res = client.get("/api/notifications/", headers=hdr_a)
        titles_a = [n["titulo"] for n in res.json()] if res.status_code == 200 else []
        r.check(
            "NOTIFS",
            "Authenticated GET /notifications/ returns only own notifications",
            res.status_code == 200 and "Notif A" in titles_a and "Notif B" not in titles_a,
            f"status={res.status_code}, titles={titles_a}",
        )

        res = client.patch(f"/api/notifications/{notif_b.id}/read")
        r.check("NOTIFS", "Unauthenticated PATCH /{id}/read returns 401", res.status_code == 401, f"status={res.status_code}")

        res = client.patch(f"/api/notifications/{notif_b.id}/read", headers=hdr_a)
        db.expire_all()
        notif_b_fresh = db.query(models.Notification).filter(models.Notification.id == notif_b.id).first()
        r.check(
            "NOTIFS",
            "IDOR PATCH /{other_id}/read returns 403 and leaves unread",
            res.status_code == 403 and notif_b_fresh is not None and notif_b_fresh.read is False,
            f"status={res.status_code}, read={notif_b_fresh.read if notif_b_fresh else None}",
        )

        res = client.patch(f"/api/notifications/{notif_a.id}/read", headers=hdr_a)
        r.check("NOTIFS", "Own PATCH /{id}/read returns 200", res.status_code == 200, f"status={res.status_code}")

        res = client.patch(f"/api/notifications/mark-all-read?user_id={client_b.id}")
        r.check("NOTIFS", "Unauthenticated PATCH /mark-all-read returns 401", res.status_code == 401, f"status={res.status_code}")

        res = client.patch(f"/api/notifications/mark-all-read?user_id={client_b.id}", headers=hdr_a)
        r.check("NOTIFS", "IDOR PATCH /mark-all-read?user_id=<other> returns 403", res.status_code == 403, f"status={res.status_code}")

        res = client.patch("/api/notifications/mark-all-read", headers=hdr_a)
        db.expire_all()
        notif_b_after = db.query(models.Notification).filter(models.Notification.id == notif_b.id).first()
        r.check(
            "NOTIFS",
            "Own PATCH /mark-all-read succeeds and preserves victim unread",
            res.status_code == 200 and notif_b_after is not None and notif_b_after.read is False,
            f"status={res.status_code}, victim_read={notif_b_after.read if notif_b_after else None}",
        )

        # ── 3. JWT & ENV SECRETS ──────────────────────────────────────────────
        r.check(
            "JWT_SEC",
            "No hardcoded MVP secret key & length >= 32",
            security.SECRET_KEY != "supersecretkey_chambista_mvp_development" and len(security.SECRET_KEY) >= 32,
            f"len={len(security.SECRET_KEY)}",
        )
        r.check(
            "JWT_SEC",
            "Refresh secret separated via HMAC (not +'_refresh')",
            security.REFRESH_SECRET_KEY != security.SECRET_KEY and not security.REFRESH_SECRET_KEY.endswith("_refresh"),
            f"len={len(security.REFRESH_SECRET_KEY)}",
        )

        forged_token = jwt.encode(
            {
                "sub": client_a.email,
                "type": "access",
                "exp": datetime.now(timezone.utc) + timedelta(minutes=30),
            },
            "supersecretkey_chambista_mvp_development",
            algorithm="HS256",
        )
        res_forged = client.get("/api/auth/me", headers={"Authorization": f"Bearer {forged_token}"})
        r.check(
            "JWT_SEC",
            "Token forged with old hardcoded key is rejected (401)",
            security.decode_access_token(forged_token) is None and res_forged.status_code == 401,
            f"me_status={res_forged.status_code}",
        )

        prod_empty_raises = False
        with patch.dict(os.environ, {"ENVIRONMENT": "production", "JWT_SECRET_KEY": ""}, clear=False):
            try:
                security._load_jwt_secrets()
            except RuntimeError:
                prod_empty_raises = True
        r.check("JWT_SEC", "Production without JWT_SECRET_KEY raises RuntimeError", prod_empty_raises, f"raised={prod_empty_raises}")

        prod_short_raises = False
        with patch.dict(os.environ, {"ENVIRONMENT": "production", "JWT_SECRET_KEY": "short_secret"}, clear=False):
            try:
                security._load_jwt_secrets()
            except RuntimeError:
                prod_short_raises = True
        r.check("JWT_SEC", "Production with short JWT_SECRET_KEY (<32) raises RuntimeError", prod_short_raises, f"raised={prod_short_raises}")

        # ── 4. CORS ───────────────────────────────────────────────────────────
        for bad_origin in (
            "https://evil-attacker.netlify.app",
            "https://chambista.netlify.app.evil.com",
            "https://attacker-chambista.netlify.app",
        ):
            cors_res = client.options(
                "/api/auth/me",
                headers={"Origin": bad_origin, "Access-Control-Request-Method": "GET"},
            )
            acao = cors_res.headers.get("access-control-allow-origin")
            r.check("CORS", f"Block untrusted origin {bad_origin}", acao is None, f"acao={acao}")

        for good_origin in (
            "https://chambista.netlify.app",
            "https://deploy-preview-12--chambista.netlify.app",
        ):
            cors_res = client.options(
                "/api/auth/me",
                headers={"Origin": good_origin, "Access-Control-Request-Method": "GET"},
            )
            acao = cors_res.headers.get("access-control-allow-origin")
            r.check("CORS", f"Allow Chambista origin {good_origin}", acao == good_origin, f"acao={acao}")

    finally:
        # Limpiar cualquier registro temporal creado (incluyendo notificación generada por la reseña)
        try:
            if created_review_ids:
                db.query(models.Review).filter(models.Review.id.in_(created_review_ids)).delete(synchronize_session=False)
            if created_user_ids:
                db.query(models.Notification).filter(models.Notification.user_id.in_(created_user_ids)).delete(synchronize_session=False)
            if created_notif_ids:
                db.query(models.Notification).filter(models.Notification.id.in_(created_notif_ids)).delete(synchronize_session=False)
            if created_booking_ids:
                db.query(models.Booking).filter(models.Booking.id.in_(created_booking_ids)).delete(synchronize_session=False)
            if created_user_ids:
                db.query(models.Usuario).filter(models.Usuario.id.in_(created_user_ids)).delete(synchronize_session=False)
            db.commit()
        finally:
            db.close()

    total = r.passed + r.failed
    pct = (r.passed / total * 100.0) if total else 0.0
    print(f"\n=== RESUMEN SEGURIDAD CRÍTICA: {r.passed}/{total} ({pct:.1f}%) APROBADAS | {r.failed} FALLIDAS ===", flush=True)
    if r.failed > 0:
        sys.exit(1)


if __name__ == "__main__":
    run_suite()
