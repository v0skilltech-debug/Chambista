# -*- coding: utf-8 -*-
"""
Pruebas de Fase 0 (seguridad crítica) + Fase 1/2 (taxonomía única, ubigeo, emergencias, ranking).
Uso:
  backend\\venv\\Scripts\\python.exe backend\\test_phase0_and_ai_v2.py
"""

import sys
import uuid
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient  # noqa: E402
from core import security  # noqa: E402
from database import SessionLocal  # noqa: E402
from main import app  # noqa: E402
import models  # noqa: E402
from services import ai_service, ubigeo_service  # noqa: E402

client = TestClient(app)


class Runner:
    def __init__(self):
        self.passed = 0
        self.failed = 0

    def check(self, group: str, name: str, cond: bool, info: str = ""):
        if cond:
            self.passed += 1
            print(f"[PASS] [{group}] {name} :: {info}", flush=True)
        else:
            self.failed += 1
            print(f"[FAIL] [{group}] {name} :: {info}", flush=True)


def run_suite():
    r = Runner()
    db = SessionLocal()
    tag = uuid.uuid4().hex[:8]
    created_users: list[int] = []
    created_convs: list[int] = []
    created_bookings: list[int] = []

    try:
        pwd_hash = security.get_password_hash("StrongPass123!")
        # Dos usuarios con EXACTAMENTE el mismo nombre ("Juan") para validar S1
        juan1 = models.Usuario(nombre="Juan", email=f"juan1_{tag}@chambista.pe", rol="cliente", activo=True, hashed_password=pwd_hash)
        juan2 = models.Usuario(nombre="Juan", email=f"juan2_{tag}@chambista.pe", rol="cliente", activo=True, hashed_password=pwd_hash)
        prov = models.Usuario(nombre="Tecnico", email=f"prov_{tag}@chambista.pe", rol="trabajador", activo=True, hashed_password=pwd_hash)
        db.add_all([juan1, juan2, prov])
        db.commit()
        db.refresh(juan1)
        db.refresh(juan2)
        db.refresh(prov)
        created_users.extend([juan1.id, juan2.id, prov.id])

        h_j1 = {"Authorization": f"Bearer {security.create_access_token({'sub': juan1.email})}"}
        h_j2 = {"Authorization": f"Bearer {security.create_access_token({'sub': juan2.email})}"}
        h_prov = {"Authorization": f"Bearer {security.create_access_token({'sub': prov.email})}"}

        # S1 + S2: Chats con cliente_id y remitente calculado en servidor
        c_res = client.post("/api/chat/conversaciones", headers=h_j1, json={
            "cliente_username": "Juan",
            "prestador_id": str(prov.id),
            "prestador_nombre": "Tecnico",
            "prestador_categoria": "Electricidad",
        })
        conv_id = c_res.json().get("id") if c_res.status_code == 200 else None
        if conv_id:
            created_convs.append(conv_id)
        r.check("S1_CHAT", "Juan1 crea conversación", c_res.status_code == 200 and conv_id is not None, f"id={conv_id}")

        # Juan2 (mismo nombre 'Juan') NO debe poder leer mensajes de Juan1
        leak_res = client.get(f"/api/chat/conversaciones/{conv_id}/mensajes", headers=h_j2)
        r.check("S1_CHAT", "Juan2 (mismo nombre) bloqueado en chat de Juan1 (403)", leak_res.status_code == 403, f"status={leak_res.status_code}")

        # S2: Juan1 intenta enviar remitente="prestador" -> servidor fuerza "cliente"
        spoof_msg = client.post(f"/api/chat/conversaciones/{conv_id}/mensajes", headers=h_j1, json={
            "texto": "Hola, soy el tecnico falso",
            "remitente": "prestador",
        })
        r.check(
            "S2_CHAT",
            "Servidor fuerza remitente='cliente' cuando escribe el cliente",
            spoof_msg.status_code == 200 and spoof_msg.json().get("remitente") == "cliente",
            f"remitente={spoof_msg.json().get('remitente')}",
        )

        # S3: Escalada de rol en /register bloqueada
        reg_res = client.post("/api/auth/register", json={
            "nombre": "Escalador",
            "email": f"esc_{tag}@chambista.pe",
            "password": "StrongPass123!",
            "rol": "empresa",
        })
        if reg_res.status_code == 200:
            created_users.append(reg_res.json()["id"])
        r.check(
            "S3_AUTH",
            "POST /register con rol='empresa' fuerza rol='cliente'",
            reg_res.status_code == 200 and reg_res.json().get("rol") == "cliente",
            f"rol={reg_res.json().get('rol') if reg_res.status_code == 200 else reg_res.text}",
        )

        # S4: Máquina de estados de reservas
        from sqlalchemy import func as sa_func
        max_b = db.query(sa_func.max(models.Booking.id)).scalar() or 0
        b = models.Booking(id=max(max_b, 2000) + 1, cliente_id=juan1.id, provider_id=prov.id, servicio="Electricidad", estado="nueva")
        db.add(b)
        db.commit()
        db.refresh(b)
        created_bookings.append(b.id)

        # Proveedor no puede saltar de nueva -> completada
        bad_jump = client.patch(f"/api/bookings/{b.id}?estado=completada", headers=h_prov)
        r.check("S4_BOOK", "Salto inválido nueva->completada rechazado (400)", bad_jump.status_code == 400, f"status={bad_jump.status_code}")

        # Proveedor acepta: nueva -> programada (200)
        ok_prog = client.patch(f"/api/bookings/{b.id}?estado=programada", headers=h_prov)
        r.check("S4_BOOK", "Proveedor acepta nueva->programada (200)", ok_prog.status_code == 200, f"status={ok_prog.status_code}")

        # Proveedor NO puede autocompletar programada -> completada (403)
        self_comp = client.patch(f"/api/bookings/{b.id}?estado=completada", headers=h_prov)
        r.check("S4_BOOK", "Proveedor no puede marcar completada (403)", self_comp.status_code == 403, f"status={self_comp.status_code}")

        # Cliente SÍ confirma programada -> completada (200)
        cli_comp = client.patch(f"/api/bookings/{b.id}?estado=completada", headers=h_j1)
        r.check("S4_BOOK", "Cliente confirma programada->completada (200)", cli_comp.status_code == 200, f"status={cli_comp.status_code}")

        # S6: Pago tokenizado sin PAN
        card_res = client.post("/api/payments/methods", headers=h_j1, json={
            "brand": "Visa",
            "last4": "4242",
            "card_token": "tok_test_123",
            "exp_month": 12,
            "exp_year": 2029,
            "cardholder": "Juan Perez",
        })
        r.check("S6_PAY", "Tokenización acepta last4 sin PAN (201)", card_res.status_code == 201 and card_res.json().get("last4") == "4242", f"status={card_res.status_code}")

        # Taxonomía única + Ubigeo + Emergencias + Search ranking
        tax_res = client.get("/api/ai/taxonomy")
        r.check("F1_TAX", "GET /api/ai/taxonomy retorna 12 categorías", tax_res.status_code == 200 and len(tax_res.json().get("categories", [])) == 12, f"count={len(tax_res.json().get('categories', []))}")

        r.check("F2_UBIGEO", "Ubigeo carga >1500 distritos del Perú", len(ubigeo_service.CANONICAL_DISTRICTS) > 1500, f"total={len(ubigeo_service.CANONICAL_DISTRICTS)}")
        r.check("F2_UBIGEO", "Fuzzy typo 'en yanawara' -> Yanahuara", ubigeo_service.extract_distrito_from_text("fuga en yanawara") == "Yanahuara", "ok")
        r.check("F2_UBIGEO", "Distrito INEI 'en Sachaca' -> Sachaca", ubigeo_service.extract_distrito_from_text("foco en Sachaca") == "Sachaca", "ok")

        emg_res = ai_service.analyze_issue("Ayuda huele a gas en mi cocina en Cayma")
        r.check(
            "F2_EMG",
            "Detector de emergencia corta flujo con 116 y urgencia alta",
            emg_res.get("model_used") == "emergency_guard" and emg_res.get("urgencia") == "alta" and "116" in emg_res.get("mensaje_usuario", "") and emg_res.get("distrito") == "Cayma",
            f"model={emg_res.get('model_used')}, dist={emg_res.get('distrito')}",
        )

        prov_perfil = models.PerfilPrestador(
            usuario_id=prov.id,
            oficio_principal="Gasfitería",
            servicios="Gasfitería",
            zonas_atencion="Cayma",
            atiende_emergencias=True,
        )
        db.add(prov_perfil)
        db.commit()
        sr_res = client.post("/api/search/", json={"oficio": "plomeria", "distrito": "Cayma", "urgencia": "alta"})
        r.check("F2_SEARCH", "Search normaliza sinónimo 'plomeria'->gasfiteria y rankea", sr_res.status_code == 200 and len(sr_res.json()) > 0, f"hits={len(sr_res.json())}")

        # Personalización IA: nombre, provincia/distrito de perfil e historial de peticiones
        ctx_mock = {
            "nombre": "Lucia Mendoza",
            "distrito_perfil": None,
            "provincia_perfil": "Arequipa",
            "past_requests": [
                {"categoria": "electricidad", "consulta": "Mi interruptor del pasillo hace chispas", "distrito": "Arequipa"}
            ],
        }
        fb_ctx = ai_service._heuristic_fallback("Tengo un problema con mi foco", user_context=ctx_mock)
        r.check(
            "F3_CTX_FB",
            "Fallback usa nombre, provincia_perfil y antecedente de misma categoría",
            fb_ctx.get("distrito") == "Arequipa"
            and "Lucia" in fb_ctx.get("mensaje_usuario", "")
            and fb_ctx.get("antecedente_misma_categoria") == "Mi interruptor del pasillo hace chispas"
            and "Es seguimiento del caso anterior" in fb_ctx.get("quick_replies", []),
            f"dist={fb_ctx.get('distrito')}, ant={fb_ctx.get('antecedente_misma_categoria')}",
        )

        # Endpoint /api/ai/analyze con token guarda AIRequestLog y /api/ai/history lo retorna
        juan1.ciudad = "Arequipa"
        juan1.provincia = "Arequipa"
        db.commit()
        old_key = ai_service.os.environ.get("GROQ_API_KEY")
        ai_service.os.environ["GROQ_API_KEY"] = ""
        try:
            a1 = client.post("/api/ai/analyze", headers=h_j1, json={"text": "Se rompió mi foco del baño"})
            a2 = client.post("/api/ai/analyze", headers=h_j1, json={"text": "Ahora parpadea otro foco en la sala"})
            hist_res = client.get("/api/ai/history", headers=h_j1)
            guest_res = client.post("/api/ai/analyze", json={"text": "Hola Bloub"})
        finally:
            if old_key is not None:
                ai_service.os.environ["GROQ_API_KEY"] = old_key

        r.check(
            "F3_API_HIST",
            "POST /api/ai/analyze autenticado guarda historial y detecta antecedente en 2da consulta",
            a1.status_code == 200
            and a2.status_code == 200
            and a2.json().get("distrito") == "Arequipa"
            and a2.json().get("antecedente_misma_categoria") == "Se rompió mi foco del baño"
            and hist_res.status_code == 200
            and len(hist_res.json()) >= 2
            and guest_res.status_code == 200,
            f"a2_ant={a2.json().get('antecedente_misma_categoria') if a2.status_code == 200 else a2.status_code}, hist={len(hist_res.json()) if hist_res.status_code == 200 else hist_res.status_code}",
        )

    finally:
        try:
            if created_convs:
                db.query(models.Mensaje).filter(models.Mensaje.conversacion_id.in_(created_convs)).delete(synchronize_session=False)
                db.query(models.Conversacion).filter(models.Conversacion.id.in_(created_convs)).delete(synchronize_session=False)
            if created_bookings:
                db.query(models.Notification).filter(models.Notification.user_id.in_(created_users)).delete(synchronize_session=False)
                db.query(models.Booking).filter(models.Booking.id.in_(created_bookings)).delete(synchronize_session=False)
            if created_users:
                db.query(models.PerfilPrestador).filter(models.PerfilPrestador.usuario_id.in_(created_users)).delete(synchronize_session=False)
                db.query(models.AIRequestLog).filter(models.AIRequestLog.user_id.in_(created_users)).delete(synchronize_session=False)
                db.query(models.PaymentCard).filter(models.PaymentCard.user_id.in_(created_users)).delete(synchronize_session=False)
                db.query(models.Usuario).filter(models.Usuario.id.in_(created_users)).delete(synchronize_session=False)
            db.commit()
        finally:
            db.close()

    total = r.passed + r.failed
    print(f"\n=== RESUMEN FASE 0-2: {r.passed}/{total} APROBADAS | {r.failed} FALLIDAS ===", flush=True)
    if r.failed > 0:
        sys.exit(1)


if __name__ == "__main__":
    run_suite()
