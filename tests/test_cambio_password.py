"""HU-001 · Cambio de contraseña y creación de docentes (sin registro público)."""
import os

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.modulos.autenticacion.adaptadores.falso import CLAVE_DEMO, ServicioAutenticacionFalso
from app.modulos.autenticacion.adaptadores.memoria import RepositorioDocentesMemoria
from app.modulos.autenticacion.dominio import (
    CredencialesInvalidas,
    Docente,
    PasswordInvalida,
    validar_password_nueva,
)
from app.modulos.autenticacion.rutas import obtener_servicio_autenticacion
from app.modulos.autenticacion.servicio import ServicioAutenticacionReal, hashear_password

CLAVE = "ClaveDePrueba-2026"
NUEVA = "OtraClave-2027"


def servicio():
    repo = RepositorioDocentesMemoria()
    repo.agregar(Docente(1, "Uno", "uno@demo.test"), hashear_password(CLAVE, rondas=4))
    return ServicioAutenticacionReal(repo, "s" * 40)


@pytest.mark.parametrize("clave", ["", "corta", "       x", "a" * 73])
def test_reglas_de_la_contrasena_nueva(clave):
    with pytest.raises(PasswordInvalida):
        validar_password_nueva(clave)


def test_cambiar_password_y_entrar_con_la_nueva():
    s = servicio()
    s.cambiar_password(1, CLAVE, NUEVA)

    assert s.iniciar_sesion("uno@demo.test", NUEVA).docente_id == 1
    with pytest.raises(CredencialesInvalidas):
        s.iniciar_sesion("uno@demo.test", CLAVE)


def test_la_contrasena_distingue_mayusculas():
    with pytest.raises(CredencialesInvalidas):
        servicio().iniciar_sesion("uno@demo.test", CLAVE.lower())


@pytest.mark.parametrize("actual,nueva,error", [
    ("Incorrecta-2026", NUEVA, CredencialesInvalidas),
    (CLAVE, "corta", PasswordInvalida),
    (CLAVE, CLAVE, PasswordInvalida),
])
def test_cambio_rechazado(actual, nueva, error):
    s = servicio()
    with pytest.raises(error):
        s.cambiar_password(1, actual, nueva)
    assert s.iniciar_sesion("uno@demo.test", CLAVE).docente_id == 1  # la clave no cambió


def test_el_servicio_falso_cumple_el_mismo_contrato():
    s = ServicioAutenticacionFalso()
    s.cambiar_password(1, CLAVE_DEMO, "NuevaDemo-2027")
    assert s.iniciar_sesion("docente1@demo.test", "NuevaDemo-2027").docente_id == 1


@pytest.fixture
def cliente():
    s = servicio()
    app.dependency_overrides[obtener_servicio_autenticacion] = lambda: s
    yield TestClient(app)
    app.dependency_overrides.clear()


def _cabecera(cliente, clave=CLAVE):
    token = cliente.post("/auth/login", json={"correo": "uno@demo.test", "password": clave}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_ruta_cambia_la_contrasena(cliente):
    h = _cabecera(cliente)
    r = cliente.post("/auth/password", json={"actual": CLAVE, "nueva": NUEVA}, headers=h)
    assert r.status_code == 204
    assert cliente.post("/auth/login", json={"correo": "uno@demo.test", "password": NUEVA}).status_code == 200


def test_ruta_errores(cliente):
    h = _cabecera(cliente)
    sin_token = cliente.post("/auth/password", json={"actual": CLAVE, "nueva": NUEVA})
    mal_actual = cliente.post("/auth/password", json={"actual": "x", "nueva": NUEVA}, headers=h)
    corta = cliente.post("/auth/password", json={"actual": CLAVE, "nueva": "corta"}, headers=h)

    assert sin_token.status_code == 401
    # 400 (no 401) para que el frontend no lo tome como sesión vencida.
    assert mal_actual.status_code == 400 and "actual no es correcta" in mal_actual.json()["detail"]
    assert corta.status_code == 422 and "8 caracteres" in corta.json()["detail"]


@pytest.mark.skipif(not os.getenv("DATABASE_URL"), reason="Falta DATABASE_URL.")
def test_script_crea_y_restablece_un_docente(monkeypatch):
    import crear_docente
    from sqlalchemy import create_engine, delete
    from sqlalchemy.orm import Session
    from app.compartido.modelos_orm import Docente as DocenteORM
    from app.modulos.autenticacion.adaptadores.sql import RepositorioDocentesSQL

    correo = "script.prueba@demo.test"
    engine = create_engine(os.environ["DATABASE_URL"])
    with Session(engine) as s:
        s.execute(delete(DocenteORM).where(DocenteORM.correo == correo)); s.commit()
    claves = iter(["Primera-2026", "Primera-2026", "Segunda-2026", "Segunda-2026"])
    monkeypatch.setattr(crear_docente.getpass, "getpass", lambda *_: next(claves))
    try:
        monkeypatch.setattr("sys.argv", ["crear_docente", "--correo", correo, "--nombre", "Prueba"])
        assert crear_docente.main() == 0
        assert crear_docente.main() == 1  # no duplica
        monkeypatch.setattr("sys.argv", ["crear_docente", "--correo", correo.upper(), "--restablecer"])
        assert crear_docente.main() == 0
        with Session(engine) as s:
            auth = ServicioAutenticacionReal(RepositorioDocentesSQL(s), "s" * 40)
            assert auth.iniciar_sesion(correo, "Segunda-2026").docente_id
            with pytest.raises(CredencialesInvalidas):
                auth.iniciar_sesion(correo, "Primera-2026")
    finally:
        with Session(engine) as s:
            s.execute(delete(DocenteORM).where(DocenteORM.correo == correo)); s.commit()
        engine.dispose()
