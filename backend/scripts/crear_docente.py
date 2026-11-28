# -*- coding: utf-8 -*-
"""Crea la cuenta de un docente o restablece su contraseña (HU-001).

La aplicación no tiene registro público: las cuentas las crea el equipo con este
script. La contraseña se pide sin mostrarla, dos veces, y se guarda cifrada con
bcrypt. Usa DATABASE_URL del .env o del entorno (la base de Neon en producción).

    python backend/scripts/crear_docente.py --correo docente@upao.edu.pe --nombre "Walter Cueva"
    python backend/scripts/crear_docente.py --correo docente@upao.edu.pe --restablecer

El docente puede cambiar luego su contraseña desde la aplicación («Cambiar contraseña»).
"""
from __future__ import annotations

import argparse
import getpass
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import create_engine, func, select  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.compartido.config import obtener_database_url  # noqa: E402
from app.compartido.modelos_orm import Docente  # noqa: E402
from app.modulos.autenticacion.dominio import PasswordInvalida, validar_password_nueva  # noqa: E402
from app.modulos.autenticacion.servicio import hashear_password  # noqa: E402


def pedir_password() -> str:
    while True:
        clave = getpass.getpass("Contraseña (no se muestra; distingue mayúsculas): ")
        try:
            validar_password_nueva(clave)
        except PasswordInvalida as error:
            print(error)
            continue
        if clave == getpass.getpass("Repite la contraseña: "):
            return clave
        print("Las contraseñas no coinciden. Inténtalo de nuevo.")


def main() -> int:
    parser = argparse.ArgumentParser(description="Crear un docente o restablecer su contraseña")
    parser.add_argument("--correo", required=True)
    parser.add_argument("--nombre", help="Obligatorio al crear una cuenta nueva")
    parser.add_argument("--restablecer", action="store_true",
                        help="Cambia la contraseña de un docente que ya existe")
    args = parser.parse_args()
    correo = args.correo.strip()
    if "@" not in correo:
        parser.error("El correo no es válido.")

    engine = create_engine(obtener_database_url(), pool_pre_ping=True)
    try:
        with Session(engine) as sesion:
            docente = sesion.scalar(select(Docente).where(func.lower(Docente.correo) == correo.lower()))
            if args.restablecer:
                if docente is None:
                    print(f"No existe un docente con el correo {correo}.")
                    return 1
                docente.password_hash = hashear_password(pedir_password())
                sesion.commit()
                print(f"Contraseña restablecida para {docente.correo}.")
                return 0
            if docente is not None:
                print(f"Ya existe un docente con el correo {docente.correo}. Usa --restablecer.")
                return 1
            if not (args.nombre or "").strip():
                parser.error("Falta --nombre para crear la cuenta.")
            sesion.add(Docente(nombre=args.nombre.strip(), correo=correo,
                               password_hash=hashear_password(pedir_password()), activo=True))
            sesion.commit()
            print(f"Docente creado: {correo}")
            return 0
    finally:
        engine.dispose()


if __name__ == "__main__":
    raise SystemExit(main())
