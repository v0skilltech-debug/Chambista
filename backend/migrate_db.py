# -*- coding: utf-8 -*-
import os
import sys

# Add the backend directory to Python path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from database import engine, Base
from sqlalchemy import text

def run_migration():
    if os.getenv("RESET_DB_ON_STARTUP", "").lower() == "true":
        print("RESET_DB_ON_STARTUP=true -> Reiniciando base de datos desde 0...")
        Base.metadata.drop_all(bind=engine)
        Base.metadata.create_all(bind=engine)
        print("Base de datos reiniciada desde 0 con éxito.")
        return

    print("Iniciando migración de base de datos en caliente...")
    statements = [
        ("usuarios.departamento", "ALTER TABLE usuarios ADD COLUMN departamento VARCHAR;"),
        ("usuarios.provincia", "ALTER TABLE usuarios ADD COLUMN provincia VARCHAR;"),
        ("perfiles_cliente.provincia", "ALTER TABLE perfiles_cliente ADD COLUMN provincia VARCHAR;"),
        ("conversaciones.cliente_id", "ALTER TABLE conversaciones ADD COLUMN cliente_id INTEGER;"),
        ("bookings.horario_flexible", "ALTER TABLE bookings ADD COLUMN horario_flexible BOOLEAN DEFAULT 0;"),
        ("bookings.cotizacion_solicitada", "ALTER TABLE bookings ADD COLUMN cotizacion_solicitada BOOLEAN DEFAULT 0;"),
        ("bookings.cotizacion_detalle", "ALTER TABLE bookings ADD COLUMN cotizacion_detalle TEXT;"),
        ("bookings.cotizacion_monto", "ALTER TABLE bookings ADD COLUMN cotizacion_monto FLOAT;"),
        ("bookings.cotizacion_estado", "ALTER TABLE bookings ADD COLUMN cotizacion_estado VARCHAR;"),
    ]
    for label, sql in statements:
        try:
            with engine.begin() as conn:
                conn.execute(text(sql))
            print(f"Columna '{label}' agregada.")
        except Exception as e:
            print(f"Columna '{label}' ya existe o no se pudo agregar:", e)

    # Create any missing tables (like payment_cards)
    print("Creando tablas faltantes si las hubiera...")
    Base.metadata.create_all(bind=engine)
    print("Migración completada con éxito.")

if __name__ == "__main__":
    run_migration()
