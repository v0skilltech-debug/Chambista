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


def test_5_users_5_providers_flow_and_isolation():
    run_id = uuid.uuid4().hex[:8]
    clients = []
    providers = []

    print(f"\n--- Creando 5 usuarios nuevos y 5 proveedores nuevos (run={run_id}) ---")
    for i in range(1, 6):
        c_id, c_hdr = _register_and_login(
            email=f"cliente_{i}_{run_id}@chambista.pe",
            nombre=f"Cliente Test {i}",
            rol="cliente",
            dni=f"700000{i:02d}",
            telefono=f"9876543{i:02d}",
        )
        p_id, p_hdr = _register_and_login(
            email=f"proveedor_{i}_{run_id}@chambista.pe",
            nombre=f"Proveedor Test {i}",
            rol="trabajador",
            dni=f"800000{i:02d}",
            telefono=f"9123456{i:02d}",
        )
        clients.append({"id": c_id, "headers": c_hdr, "idx": i, "email": f"cliente_{i}_{run_id}@chambista.pe", "nombre": f"Cliente Test {i}"})
        providers.append({"id": p_id, "headers": p_hdr, "idx": i, "email": f"proveedor_{i}_{run_id}@chambista.pe", "nombre": f"Proveedor Test {i}"})

    records = []

    print("--- Ejecutando contacto, reserva sin hora fija y cotización por continuidad ---")
    for i in range(5):
        c = clients[i]
        p = providers[i]

        # 1. Cliente contacta al proveedor (crear conversación)
        conv_res = client.post(
            "/api/chat/conversaciones",
            json={
                "cliente_username": c["email"],
                "prestador_id": str(p["id"]),
                "prestador_nombre": p["nombre"],
                "prestador_categoria": "Gasfitería",
            },
            headers=c["headers"],
        )
        assert conv_res.status_code in (200, 201), f"Error creando conversación {i+1}: {conv_res.text}"
        conv_id = conv_res.json()["id"]

        # 2. Cliente envía mensaje inicial
        msg_c = client.post(
            f"/api/chat/conversaciones/{conv_id}/mensajes",
            json={"remitente": "cliente", "texto": f"Hola proveedor {i+1}, necesito un trabajo sin hora fija."},
            headers=c["headers"],
        )
        assert msg_c.status_code in (200, 201), f"Error enviando mensaje cliente {i+1}: {msg_c.text}"

        # 3. Proveedor responde
        msg_p = client.post(
            f"/api/chat/conversaciones/{conv_id}/mensajes",
            json={"remitente": "prestador", "texto": f"Hola cliente {i+1}, claro, coordinamos el horario."},
            headers=p["headers"],
        )
        assert msg_p.status_code in (200, 201), f"Error enviando mensaje proveedor {i+1}: {msg_p.text}"

        # 4. Cliente crea reserva SIN elegir hora (horario_flexible=True, sin registro fijo)
        booking_res = client.post(
            "/api/bookings/",
            json={
                "cliente_id": c["id"],
                "provider_id": p["id"],
                "servicio": f"Servicio flexible {i+1}",
                "fecha": "2026-12-20",
                "horario_flexible": True,
                "direccion": f"Av. Test {i+1}00, Lima",
                "descripcion": "No tiene registro fijo de hora",
            },
            headers=c["headers"],
        )
        assert booking_res.status_code == 201, f"Error creando reserva {i+1}: {booking_res.text}"
        b_data = booking_res.json()
        assert b_data["horario_flexible"] is True
        assert b_data["hora"] == "Por coordinar"
        booking_id = b_data["id"]

        # 5. Solicitar cotización si falta algo durante la continuidad del proceso
        cot_req = client.post(
            f"/api/bookings/{booking_id}/cotizacion",
            json={"detalle": f"Falta material adicional para el servicio {i+1}"},
            headers=c["headers"],
        )
        assert cot_req.status_code == 200, f"Error solicitando cotización {i+1}: {cot_req.text}"
        assert cot_req.json()["cotizacion_solicitada"] is True
        assert cot_req.json()["cotizacion_estado"] == "solicitada"

        # 6. Proveedor envía el monto de la cotización
        cot_resp = client.put(
            f"/api/bookings/{booking_id}/cotizacion",
            json={"monto": 150.0 + (i * 25), "estado": "enviada"},
            headers=p["headers"],
        )
        assert cot_resp.status_code == 200, f"Error respondiendo cotización {i+1}: {cot_resp.text}"
        assert cot_resp.json()["cotizacion_monto"] == 150.0 + (i * 25)
        assert cot_resp.json()["cotizacion_estado"] == "enviada"

        # 7. Verificar que los datos se guardaron correctamente
        list_c = client.get("/api/bookings/", headers=c["headers"])
        assert list_c.status_code == 200
        assert any(b["id"] == booking_id and b["cotizacion_monto"] == 150.0 + (i * 25) for b in list_c.json()), f"Booking {booking_id} no encontrado o monto distinto en: {list_c.json()}"

        records.append({"conv_id": conv_id, "booking_id": booking_id, "client": c, "provider": p})

    print("--- Verificando aislamiento de datos (que no compartan datos entre cuentas) ---")
    for i in range(5):
        for j in range(5):
            if i == j:
                continue
            c_i = records[i]["client"]
            p_i = records[i]["provider"]
            c_j = records[j]["client"]
            conv_j = records[j]["conv_id"]
            booking_j = records[j]["booking_id"]

            # Cliente i no puede ver reservas de Cliente j
            res_b = client.get(f"/api/bookings/?cliente_id={c_j['id']}", headers=c_i["headers"])
            assert res_b.status_code == 403, f"IDOR: Cliente {i+1} accedió a reservas de Cliente {j+1}"

            # Cliente i no puede leer mensajes de la conversación j
            res_m = client.get(f"/api/chat/conversaciones/{conv_j}/mensajes", headers=c_i["headers"])
            assert res_m.status_code == 403, f"IDOR: Cliente {i+1} leyó mensajes de conversación {j+1}"

            # Cliente i no puede pedir cotización en la reserva j
            res_cot = client.post(
                f"/api/bookings/{booking_j}/cotizacion",
                json={"detalle": "Intento no autorizado"},
                headers=c_i["headers"],
            )
            assert res_cot.status_code == 403, f"IDOR: Cliente {i+1} pidió cotización en reserva {j+1}"

            # Proveedor i no puede leer mensajes de la conversación j
            res_pm = client.get(f"/api/chat/conversaciones/{conv_j}/mensajes", headers=p_i["headers"])
            assert res_pm.status_code == 403, f"IDOR: Proveedor {i+1} leyó mensajes de conversación {j+1}"

            # Proveedor i no puede responder cotización de la reserva j
            res_pcot = client.put(
                f"/api/bookings/{booking_j}/cotizacion",
                json={"monto": 999.0},
                headers=p_i["headers"],
            )
            assert res_pcot.status_code == 403, f"IDOR: Proveedor {i+1} respondió cotización de reserva {j+1}"

    print("Todas las pruebas de 5x5 usuarios/proveedores, horario flexible, cotización y aislamiento pasaron con éxito.")


if __name__ == "__main__":
    test_5_users_5_providers_flow_and_isolation()
