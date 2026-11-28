"""Defectos de las pruebas de caja negra (27/11/2026) y su corrección.

1. Las rutas de proyectos y de evidencias respondían sin token y a cualquier docente.
2. Se podía reactivar un proyecto solo en el frontend; el backend no tenía la ruta.
3. Se guardaban cortes con fecha futura o anterior al inicio del proyecto.
4. La pestaña Notion de un proyecto demo («dataset:N») consultaba la API real.
5. Sin NOTION_TOKEN el mensaje decía que Notion rechazó las credenciales.
"""
from datetime import date, datetime
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from app.main import app
from app.modulos.autenticacion.adaptadores.memoria import RepositorioDocentesMemoria
from app.modulos.autenticacion.dominio import Docente
from app.modulos.autenticacion.rutas import obtener_servicio_autenticacion
from app.modulos.autenticacion.servicio import ServicioAutenticacionReal, hashear_password
from app.modulos.evidencias.adaptadores.notion.cliente import NotionSinToken
from app.modulos.evidencias.rutas_tareas import obtener_fuente_tareas
from app.modulos.evidencias.tareas import consultar_tareas
from app.modulos.proyectos.adaptadores.memoria import RepositorioProyectosMemoria
from app.modulos.proyectos.rutas import obtener_servicio
from app.modulos.proyectos.servicio import ServicioProyectos
from app.modulos.supervision.rutas import _check_cutoff_in_range
from app.modulos.supervision.service import LIMA

CLAVE = "ClaveDePrueba-2026"
PROYECTO = {
    "nombre": "P", "curso": "C", "fecha_inicio": "2026-09-21", "fecha_fin": "2026-11-30",
    "url_publica": "https://x.example.com", "elemento_verificar": "h1",
    "integrantes": [{"nombre": "Integrante 1"}],
    "fuentes": {"github": "https://github.com/o/r", "notion": "dataset:2"},
}


class NotionQueNoDebeLlamarse:
    def obtener_evidencias(self, *a, **k):
        raise AssertionError("un proyecto demo no debe consultar la API de Notion")


@pytest.fixture
def cliente():
    docentes = RepositorioDocentesMemoria()
    docentes.agregar(Docente(1, "Uno", "uno@demo.test"), hashear_password(CLAVE, rondas=4))
    docentes.agregar(Docente(2, "Dos", "dos@demo.test"), hashear_password(CLAVE, rondas=4))
    auth = ServicioAutenticacionReal(docentes, "s" * 40)
    proyectos = ServicioProyectos(RepositorioProyectosMemoria())
    app.dependency_overrides[obtener_servicio_autenticacion] = lambda: auth
    app.dependency_overrides[obtener_servicio] = lambda: proyectos
    app.dependency_overrides[obtener_fuente_tareas] = lambda: NotionQueNoDebeLlamarse()
    yield TestClient(app)
    app.dependency_overrides.clear()


def cabecera(cliente, correo):
    token = cliente.post("/auth/login", json={"correo": correo, "password": CLAVE}).json()["token"]
    return {"Authorization": f"Bearer {token}"}


def test_rutas_de_proyectos_y_evidencias_exigen_token(cliente):
    uno = cabecera(cliente, "uno@demo.test")
    pid = cliente.post("/proyectos", json=PROYECTO, headers=uno).json()["id"]

    assert cliente.post("/proyectos", json=PROYECTO).status_code == 401
    assert cliente.get("/proyectos").status_code == 401
    assert cliente.patch(f"/proyectos/{pid}/desactivar").status_code == 401
    for ruta in ("commits", "tareas", "documentos"):
        assert cliente.get(f"/proyectos/{pid}/{ruta}").status_code == 401, ruta


def test_otro_docente_no_ve_ni_cambia_proyectos_ajenos(cliente):
    uno, dos = cabecera(cliente, "uno@demo.test"), cabecera(cliente, "dos@demo.test")
    pid = cliente.post("/proyectos", json=PROYECTO, headers=uno).json()["id"]

    assert cliente.get("/proyectos", headers=dos).json() == []
    assert cliente.patch(f"/proyectos/{pid}/desactivar", headers=dos).status_code == 404
    for ruta in ("commits", "tareas", "documentos"):
        assert cliente.get(f"/proyectos/{pid}/{ruta}", headers=dos).status_code == 404, ruta
    assert cliente.get(f"/proyectos/{pid}", headers=uno).json()["activo"] is True


def test_reactivar_un_proyecto_desactivado(cliente):
    uno = cabecera(cliente, "uno@demo.test")
    pid = cliente.post("/proyectos", json=PROYECTO, headers=uno).json()["id"]
    assert cliente.patch(f"/proyectos/{pid}/desactivar", headers=uno).json()["activo"] is False

    r = cliente.patch(f"/proyectos/{pid}/reactivar", headers=uno)

    assert r.status_code == 200 and r.json()["activo"] is True
    assert [p["id"] for p in cliente.get("/proyectos", headers=uno).json()] == [pid]


def test_tareas_de_un_proyecto_demo_salen_del_dataset(cliente):
    uno = cabecera(cliente, "uno@demo.test")
    pid = cliente.post("/proyectos", json=PROYECTO, headers=uno).json()["id"]

    cuerpo = cliente.get(f"/proyectos/{pid}/tareas", headers=uno).json()

    assert cuerpo["estado"] == "ok" and cuerpo["total"] == 8  # proyecto 2 del dataset TA-017
    assert cuerpo["proyecto_id"] == pid


def test_sin_token_de_notion_el_mensaje_lo_dice():
    class SinToken:
        def obtener_evidencias(self, *a, **k):
            raise NotionSinToken("Falta NOTION_TOKEN.")

    consulta = consultar_tareas(SinToken(), "base", 1)

    assert consulta.estado == "fallo" and consulta.tareas == []
    assert "no tiene un token de Notion" in consulta.error
    assert "rechazó" not in consulta.error


PROYECTO_CORTE = SimpleNamespace(fecha_inicio=date(2026, 9, 21))


@pytest.mark.parametrize("corte", [None, "2026-09-21T23:59:59-05:00", "2026-10-12T23:59:59-05:00"])
def test_cortes_dentro_del_periodo_se_aceptan(corte):
    _check_cutoff_in_range(corte, PROYECTO_CORTE)


def test_corte_de_hoy_se_acepta():
    hoy = datetime.now(LIMA).date().isoformat()
    _check_cutoff_in_range(f"{hoy}T23:59:59-05:00", PROYECTO_CORTE)


@pytest.mark.parametrize("corte,mensaje", [
    ("2999-12-31T23:59:59-05:00", "posterior a hoy"),
    ("2026-09-01T23:59:59-05:00", "anterior al inicio del proyecto (21/09/2026)"),
])
def test_cortes_fuera_del_periodo_dan_422(corte, mensaje):
    with pytest.raises(HTTPException) as error:
        _check_cutoff_in_range(corte, PROYECTO_CORTE)
    assert error.value.status_code == 422 and mensaje in error.value.detail
