# -*- coding: utf-8 -*-
import uuid
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def _register_and_login(email: str, nombre: str, rol: str, dni: str, telefono: str):
    password = "PasswordStrong123!"
    reg_res = client.post(
        "/api/auth/register",
        json={
            "nombre": nombre,
            "email": email,
            "password": password,
            "telefono": telefono,
            "dni": dni,
            "rol": rol,
        },
    )
    assert reg_res.status_code in (200, 201), f"Error registrando {email}: {reg_res.text}"
    user_data = reg_res.json()

    login_res = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == 200, f"Error login {email}: {login_res.text}"
    token = login_res.json()["access_token"]
    return user_data["id"], {"Authorization": f"Bearer {token}"}


def test_post_process_continuity():
    run_id = uuid.uuid4().hex[:8]
    c1_id, c1_hdr = _register_and_login(f"c1_{run_id}@chambista.pe", "Cliente Cont 1", "cliente", "71111101", "987111101")
    c2_id, c2_hdr = _register_and_login(f"c2_{run_id}@chambista.pe", "Cliente Cont 2", "cliente", "71111102", "987111102")
    p1_id, p1_hdr = _register_and_login(f"p1_{run_id}@chambista.pe", "Proveedor Cont 1", "trabajador", "81111101", "912111101")
    p2_id, p2_hdr = _register_and_login(f"p2_{run_id}@chambista.pe", "Proveedor Cont 2", "trabajador", "81111102", "912111102")

    # 1. Reserva flexible sin hora fija
    b_res = client.post(
        "/api/bookings/",
        json={
            "cliente_id": c1_id,
            "provider_id": p1_id,
            "servicio": "Instalación eléctrica",
            "fecha": "2026-12-22",
            "horario_flexible": True,
            "direccion": "Av. Continuidad 123",
        },
        headers=c1_hdr,
    )
    assert b_res.status_code == 201, f"Error creando reserva: {b_res.text}"
    b_id = b_res.json()["id"]

    # 2. Proveedor envía cotización directa con detalle
    cot_res = client.put(
        f"/api/bookings/{b_id}/cotizacion",
        json={"monto": 280.0, "detalle": "Incluye cableado y tablero", "estado": "enviada"},
        headers=p1_hdr,
    )
    assert cot_res.status_code == 200, f"Error enviando cotización: {cot_res.text}"
    assert cot_res.json()["cotizacion_monto"] == 280.0
    assert cot_res.json()["cotizacion_detalle"] == "Incluye cableado y tablero"

    # 3. Continuidad post-proceso: cambios de estado por el proveedor y cierre por el cliente
    for next_state in ["programada", "en camino", "iniciado"]:
        st_res = client.patch(
            f"/api/bookings/{b_id}",
            params={"estado": next_state},
            headers=p1_hdr,
        )
        assert st_res.status_code == 200, f"Error cambiando estado a {next_state}: {st_res.text}"
        assert st_res.json()["estado"] == next_state

    st_done = client.patch(
        f"/api/bookings/{b_id}",
        params={"estado": "completada"},
        headers=c1_hdr,
    )
    assert st_done.status_code == 200, f"Error completando reserva por cliente: {st_done.text}"
    assert st_done.json()["estado"] == "completada"

    # 4. Verificar que el cliente ve el estado final y el monto cotizado
    list_c1 = client.get("/api/bookings/", headers=c1_hdr)
    assert list_c1.status_code == 200
    found = [b for b in list_c1.json() if b["id"] == b_id]
    assert len(found) == 1
    assert found[0]["estado"] == "completada"
    assert found[0]["cotizacion_monto"] == 280.0

    # 5. Cliente deja reseña post-servicio
    rev_res = client.post(
        "/api/reviews/",
        json={
            "booking_id": b_id,
            "provider_id": p1_id,
            "cliente_id": c1_id,
            "rating": 5.0,
            "texto": "Excelente continuidad y trabajo.",
        },
        headers=c1_hdr,
    )
    assert rev_res.status_code in (200, 201), f"Error creando reseña: {rev_res.text}"

    # 6. Verificar aislamiento en continuidad post-proceso
    st_idor_c2 = client.patch(f"/api/bookings/{b_id}", params={"estado": "rechazada"}, headers=c2_hdr)
    assert st_idor_c2.status_code == 403, f"IDOR: Cliente 2 cambió estado de reserva 1: {st_idor_c2.status_code}"

    st_idor_p2 = client.patch(f"/api/bookings/{b_id}", params={"estado": "rechazada"}, headers=p2_hdr)
    assert st_idor_p2.status_code == 403, f"IDOR: Proveedor 2 cambió estado de reserva 1: {st_idor_p2.status_code}"

    print("Todas las pruebas de continuidad post-proceso (cotización -> estados -> reseña -> aislamiento) pasaron con éxito.")


if __name__ == "__main__":
    test_post_process_continuity()
