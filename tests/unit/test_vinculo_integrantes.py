"""Vínculo 1 a 1 de cada integrante con su identidad en Notion, GitHub y Drive.

- Una misma identidad no puede ir en dos integrantes (ni dos veces en uno).
- La verificación de GitHub y Drive dice si el sistema ve la fuente y quiénes aparecen.
- La propuesta de vínculo usa primero el correo y luego el nombre, sin repetir usuarios.
- La evidencia se agrupa por el vínculo confirmado, no por parecido de nombres.
"""
from datetime import date, datetime, timezone

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.modulos.autenticacion.rutas import docente_actual
from app.modulos.evidencias import verificacion_fuentes as vf
from app.modulos.evidencias.adaptadores.github.cliente import GitHubClient, GitHubError
from app.modulos.evidencias.integrantes import avance_por_integrante
from app.modulos.evidencias.notion_verificacion import personas_de
from app.modulos.proyectos.adaptadores.memoria import RepositorioProyectosMemoria
from app.modulos.proyectos.rutas import obtener_servicio
from app.modulos.proyectos.servicio import ServicioProyectos

PROYECTO = {
    "nombre": "Sistema de reservas", "curso": "Taller Integrador 1",
    "fecha_inicio": "2026-09-28", "fecha_fin": "2026-11-20",
    "url_publica": "https://reservas.example.com", "elemento_verificar": "#boton",
    "fuentes": {"github": "o/r", "notion": "n", "drive": "d"},
}


@pytest.fixture
def cliente():
    servicio = ServicioProyectos(RepositorioProyectosMemoria())
    app.dependency_overrides[obtener_servicio] = lambda: servicio
    app.dependency_overrides[docente_actual] = lambda: 1
    yield TestClient(app)
    app.dependency_overrides.clear()


# -- unicidad ----------------------------------------------------------------------

@pytest.mark.parametrize(("integrantes", "mensaje"), [
    ([{"nombre": "Ana Torres"}, {"nombre": "ana  torres"}], "El integrante «ana  torres» está repetido."),
    ([{"nombre": "Ana", "usuarios_github": "dev1"}, {"nombre": "Luis", "usuarios_github": "@DEV1"}],
     "Un mismo usuario de GitHub no puede ir dos veces: está en «Ana» y «Luis»."),
    ([{"nombre": "Ana", "usuarios_github": "dev1, dev1"}],
     "Un mismo usuario de GitHub no puede ir dos veces: está en el mismo integrante."),
    ([{"nombre": "Ana", "nombre_notion": "Torres"}, {"nombre": "Luis", "nombre_notion": "Tórres"}],
     "Un mismo usuario de Notion no puede ir dos veces: está en «Ana» y «Luis»."),
    ([{"nombre": "Ana", "usuarios_drive": "Ana T"}, {"nombre": "Luis", "usuarios_drive": "ana t"}],
     "Un mismo usuario de Drive no puede ir dos veces: está en «Ana» y «Luis»."),
])
def test_una_identidad_no_se_repite(cliente, integrantes, mensaje):
    r = cliente.post("/proyectos", json={**PROYECTO, "integrantes": integrantes})
    assert r.status_code == 422
    assert r.json()["detail"] == mensaje


def test_vinculo_completo_se_guarda_y_se_devuelve(cliente):
    integrantes = [{"nombre": "Ana Torres", "nombre_notion": "Ana", "usuarios_github": "ana-dev",
                    "usuarios_drive": "Ana Torres"},
                   {"nombre": "Luis Vega", "usuarios_github": "luisv"}]
    r = cliente.post("/proyectos", json={**PROYECTO, "integrantes": integrantes})
    assert r.status_code == 201
    ana = r.json()["integrantes"][0]
    assert (ana["nombre_notion"], ana["usuarios_github"], ana["usuarios_drive"]) == ("Ana", "ana-dev", "Ana Torres")


# -- verificación de GitHub y Drive --------------------------------------------------

def _commit(login, nombre, correo):
    return {"author": {"login": login} if login else None,
            "commit": {"author": {"name": nombre, "email": correo}}}


def test_verificar_github_lista_autores_sin_correos(monkeypatch):
    monkeypatch.setattr(vf, "cargar_env", lambda: {})
    monkeypatch.setattr(GitHubClient, "_get", lambda self, ruta, params=None: (
        {"full_name": "o/r", "private": False, "default_branch": "main"}, {}))
    monkeypatch.setattr(GitHubClient, "_paginado", lambda self, ruta, params=None, max_paginas=10: [
        _commit("ana-dev", "Ana Torres", "ana@ejemplo.test"), _commit("ana-dev", "Ana Torres", "ana@ejemplo.test"),
        _commit(None, "Luis Vega", "luis@ejemplo.test")])
    r = vf.verificar_github("https://github.com/o/r")
    assert r == {"ok": True, "aviso": None, "repositorio": "o/r", "privado": False, "rama": "main", "commits": 3,
                 "autores": [{"usuario": "ana-dev", "nombre": "Ana Torres", "commits": 2},
                             {"usuario": "Luis Vega", "nombre": "Luis Vega", "commits": 1}]}
    assert "ejemplo.test" not in str(r)


def test_verificar_github_sin_acceso_o_enlace_malo(monkeypatch):
    monkeypatch.setattr(vf, "cargar_env", lambda: {})

    def falla(self, ruta, params=None):
        raise GitHubError("HTTP 404 al consultar")
    monkeypatch.setattr(GitHubClient, "_get", falla)
    assert vf.verificar_github("https://github.com/o/r")["motivo"] == "sin_acceso"
    assert vf.verificar_github("https://github.com/solo-usuario")["motivo"] == "enlace"


def test_verificar_drive(monkeypatch):
    from app.modulos.evidencias.adaptadores.drive import cliente as drive

    monkeypatch.setattr(drive.DriveClient, "archivos_de_carpeta", lambda self, carpeta, maximo=None: [
        {"editor": "Ana Torres", "correo_editor": "ana@ejemplo.test"},
        {"editor": "Ana Torres", "correo_editor": "ana@ejemplo.test"}, {"editor": None}])
    assert vf.verificar_drive("https://drive.google.com/drive/folders/abc") == {
        "ok": True, "documentos": 3, "editores": [{"nombre": "Ana Torres", "documentos": 2}]}

    def falla(self, carpeta, maximo=None):
        raise drive.DriveError("HTTP 404 al consultar la carpeta de Drive")
    monkeypatch.setattr(drive.DriveClient, "archivos_de_carpeta", falla)
    monkeypatch.setenv("GOOGLE_SERVICE_ACCOUNT_JSON", '{"client_email": "sistema@proyecto.iam.gserviceaccount.com"}')
    r = vf.verificar_drive("https://drive.google.com/drive/folders/abc")
    assert r["motivo"] == "sin_acceso" and "sistema@proyecto.iam.gserviceaccount.com" in r["mensaje"]


# -- propuesta de vínculo --------------------------------------------------------------

def test_personas_de_notion_con_su_cantidad_de_tareas():
    tareas = [{"personas": [{"nombre": "Ana", "correo": "ana@ejemplo.test"}]},
              {"personas": [{"nombre": "Ana", "correo": None}, {"nombre": "Luis", "correo": None}]}]
    assert personas_de(tareas) == [{"nombre": "Ana", "correo": "ana@ejemplo.test", "tareas": 2},
                                   {"nombre": "Luis", "correo": None, "tareas": 1}]


def test_propuesta_por_correo_luego_por_nombre_y_sin_repetir():
    personas = [{"nombre": "Castro", "correo": "kevin@ejemplo.test", "tareas": 5},
                {"nombre": "Reyes Guerrero Luis", "correo": None, "tareas": 4},
                {"nombre": "Jhon", "correo": None, "tareas": 2}]
    autores = [{"usuario": "jhonk16", "nombre": "jhonk16", "correos": {"kevin@ejemplo.test"}, "commits": 50},
               {"usuario": "BenjaminGRUPO6", "nombre": "Luis Benjamin Reyes Guerrero", "correos": set(), "commits": 40},
               {"usuario": "jhon17", "nombre": "Jhon Xavier", "correos": set(), "commits": 9},
               {"usuario": "jhon1212", "nombre": "Jhon Chavez", "correos": set(), "commits": 8}]
    editores = [{"nombre": "Luis Reyes", "correos": set(), "documentos": 3}]
    r = vf.sugerir_vinculos(personas, autores, editores)
    filas = {f["nombre_notion"]: f for f in r["filas"]}
    assert (filas["Castro"]["github"], filas["Castro"]["motivo_github"]) == ("jhonk16", "correo")
    assert (filas["Reyes Guerrero Luis"]["github"], filas["Reyes Guerrero Luis"]["motivo_github"]) == ("BenjaminGRUPO6", "nombre")
    assert filas["Reyes Guerrero Luis"]["drive"] == "Luis Reyes"
    # «Jhon» calza con dos autores: no se adivina.
    assert filas["Jhon"]["github"] is None
    assert [a["usuario"] for a in r["github_libres"]] == ["jhon17", "jhon1212"]
    assert "correos" not in str(r)


# -- agrupamiento por el vínculo -------------------------------------------------------

F = datetime(2026, 11, 20, tzinfo=timezone.utc)


def test_la_evidencia_se_une_por_el_vinculo_confirmado():
    evidencias = [
        {"fuente": "notion", "id_externo": "t1", "autor": "Kevin C.", "fecha": F, "descripcion": "TA-001 x",
         "estado": "Listo", "fecha_limite": None, "tipo_archivo": None},
        {"fuente": "github", "id_externo": "c1", "autor": "jhonk16", "fecha": F, "descripcion": "TA-001 y",
         "estado": None, "fecha_limite": None, "tipo_archivo": None},
        {"fuente": "drive", "id_externo": "d1", "autor": "JK Castro", "fecha": F, "descripcion": "acta.pdf",
         "estado": None, "fecha_limite": None, "tipo_archivo": "application/pdf"},
    ]
    registrados = [{"nombre": "Castro Mendez Jhon Kevin", "nombre_notion": "Kevin C.",
                    "usuarios_github": "jhonk16", "usuarios_drive": "JK Castro"}]
    r = avance_por_integrante(evidencias, registrados, hoy=date(2026, 12, 4))
    assert len(r["integrantes"]) == 1
    kevin = r["integrantes"][0]
    assert (kevin["tareas"]["asignadas"], kevin["commits"], kevin["documentos"]) == (1, 1, 1)
    assert kevin["nombre_notion"] == "Kevin C." and kevin["usuarios_drive"] == ["JK Castro"]
    assert r["verificacion"]["tareas"][0]["resultado"] == "respaldada"


def test_rutas_de_verificacion_piden_sesion():
    # Autenticación falsa: la prueba no necesita base de datos (en CI no hay DATABASE_URL).
    from app.modulos.autenticacion.adaptadores.falso import ServicioAutenticacionFalso
    from app.modulos.autenticacion.rutas import obtener_servicio_autenticacion

    app.dependency_overrides.clear()
    app.dependency_overrides[obtener_servicio_autenticacion] = lambda: ServicioAutenticacionFalso()
    sin_sesion = TestClient(app)
    for ruta in ("/fuentes/github/verificar", "/fuentes/drive/verificar"):
        assert sin_sesion.post(ruta, json={"enlace": "x"}).status_code == 401
    assert sin_sesion.post("/fuentes/vinculos", json={"notion": "n", "github": "g"}).status_code == 401
    app.dependency_overrides.clear()


def test_token_rechazado_se_reintenta_sin_token_en_repositorio_publico(monkeypatch):
    """Un GITHUB_TOKEN vencido da 401 hasta en repos públicos: se sigue sin token y se avisa."""
    import io
    import urllib.error
    import urllib.request

    llamadas = []

    class Respuesta(io.BytesIO):
        headers = {}

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

    def abrir(peticion, timeout=None):
        con_token = "Authorization" in peticion.headers
        llamadas.append(con_token)
        if con_token:
            raise urllib.error.HTTPError(peticion.full_url, 401, "Bad credentials", {}, None)
        if peticion.full_url.endswith("/repos/o/r"):
            return Respuesta(b'{"full_name": "o/r", "private": false, "default_branch": "main"}')
        return Respuesta(b'[]')

    monkeypatch.setattr(urllib.request, "urlopen", abrir)
    monkeypatch.setattr(vf, "cargar_env", lambda: {"GITHUB_TOKEN": "ghp_vencido"})
    r = vf.verificar_github("https://github.com/o/r.git")
    assert r["ok"] is True and r["repositorio"] == "o/r"
    assert "rechazado" in r["aviso"]
    assert llamadas[0] is True and llamadas[1:] and not any(llamadas[1:])


def test_enlace_con_punto_git_se_entiende():
    from app.modulos.evidencias.referencias import repositorio_github
    assert repositorio_github("https://github.com/jhon1212-beep/taller1-sistema-multiagentes.git") == \
        "jhon1212-beep/taller1-sistema-multiagentes"
