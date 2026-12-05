# -*- coding: utf-8 -*-
"""Verificación de pull requests: lo que dice cada PR frente al código que trae."""
from types import SimpleNamespace

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.compartido.db import obtener_sesion
from app.modulos.evidencias import rutas, servicio
from app.modulos.evidencias.adaptadores.github.cliente import GitHubError, RateLimitError
from app.modulos.evidencias.pull_requests import verificar_pull_requests

REGISTRADOS = [
    {"nombre": "Ana Torres", "usuarios_github": "ana-t", "nombre_notion": "Ana Torres"},
    {"nombre": "Luis Vega", "usuarios_github": "lvega", "nombre_notion": "Luis Vega"},
]
TAREAS = [
    {"fuente": "notion", "descripcion": "TA-022 Corte diario", "autor": "Ana Torres", "estado": "Listo"},
    {"fuente": "notion", "descripcion": "TA-030 Reintentos", "autor": "Ana Torres", "estado": "Listo"},
    {"fuente": "notion", "descripcion": "SP-001 Spike de agentes", "autor": "Luis Vega", "estado": "Listo"},
    {"fuente": "notion", "descripcion": "TA-041 Componentes base", "autor": "Luis Vega", "estado": "Listo"},
    {"fuente": "notion", "descripcion": "TA-050 Pendiente", "autor": "Luis Vega", "estado": "En curso"},
]


def _pr(numero, autor, titulo, commits, archivos, descripcion=""):
    return {
        "numero": numero, "titulo": titulo, "descripcion": descripcion, "autor": autor,
        "estado": "fusionado", "fecha": "2026-11-20T10:00:00Z", "url": f"https://github.com/o/r/pull/{numero}",
        "commits": [{"sha": f"{i:07d}", "autor": a, "mensaje": "x", "es_merge": False} for i, a in enumerate(commits)],
        "archivos": [{"nombre": n, "adiciones": 10, "eliminaciones": 2} for n in archivos],
    }


def _por_numero(resultado):
    return {p["numero"]: p for p in resultado["pull_requests"]}


def test_pr_respaldado_por_el_codigo_de_su_autor():
    prs = [_pr(1, "ana-t", "TA-022 corte diario", ["ana-t", "ana-t"], ["backend/corte.py", "tests/test_corte.py"])]
    pr = _por_numero(verificar_pull_requests(prs, TAREAS, REGISTRADOS))[1]
    assert pr["resultado"] == "respaldado"
    assert pr["autor"] == "Ana Torres"
    assert pr["tareas"] == ["TA-22"] and pr["tareas_visibles"] == ["TA-022"]
    assert "2 commits de Ana Torres" in pr["mensaje"]


def test_pr_con_codigo_de_otro_integrante_dice_quien_lo_escribio():
    prs = [_pr(2, "ana-t", "TA-030 reintentos", ["lvega"], ["backend/reintentos.py"])]
    pr = _por_numero(verificar_pull_requests(prs, TAREAS, REGISTRADOS))[2]
    assert pr["resultado"] == "codigo_de_otro"
    assert "lo abrió Ana Torres" in pr["mensaje"] and "es de Luis Vega" in pr["mensaje"]


def test_pr_que_solo_toca_documentacion_se_distingue():
    prs = [_pr(3, "lvega", "SP-001 comparativa", ["lvega"], ["docs/comparativa.md"])]
    pr = _por_numero(verificar_pull_requests(prs, TAREAS, REGISTRADOS))[3]
    assert pr["resultado"] == "solo_documentacion"


def test_pr_sin_tarea_y_pr_sin_cambios():
    prs = [_pr(4, "lvega", "Arreglos varios", ["lvega"], ["app.py"]),
           _pr(5, "lvega", "TA-041 componentes", [], [])]
    r = _por_numero(verificar_pull_requests(prs, TAREAS, REGISTRADOS))
    assert r[4]["resultado"] == "sin_tarea"
    assert r[5]["resultado"] == "sin_cambios"


def test_el_codigo_en_la_descripcion_tambien_cuenta():
    prs = [_pr(6, "ana-t", "Corte con reintento", ["ana-t"], ["corte.py"], descripcion="Cierra TA-030")]
    assert _por_numero(verificar_pull_requests(prs, TAREAS, REGISTRADOS))[6]["tareas"] == ["TA-30"]


def test_tarea_de_otro_responsable_queda_observada_y_en_pr_de_otro():
    prs = [_pr(7, "lvega", "TA-030 reintentos", ["lvega"], ["reintentos.py"])]
    r = verificar_pull_requests(prs, TAREAS, REGISTRADOS)
    pr = _por_numero(r)[7]
    assert pr["resultado"] == "respaldado"
    assert any("asignada en Notion a Ana Torres" in o for o in pr["observaciones"])
    tarea = next(t for t in r["tareas"] if t["codigo"] == "TA-030")
    assert tarea["resultado"] == "en_pr_de_otro"
    assert "PR #7 de Luis Vega" in tarea["mensaje"]


def test_tareas_listas_sin_pr_y_con_pr_propio():
    prs = [_pr(1, "ana-t", "TA-022", ["ana-t"], ["corte.py"])]
    r = verificar_pull_requests(prs, TAREAS, REGISTRADOS)
    por_codigo = {t["codigo"]: t for t in r["tareas"]}
    assert por_codigo["TA-022"]["resultado"] == "con_pr_propio"
    assert por_codigo["TA-041"]["resultado"] == "sin_pr"
    assert "TA-050" not in por_codigo  # solo las tareas en «Listo»
    assert r["resumen"]["tareas_listas"] == 4


def test_titulo_que_anuncia_codigo_con_solo_documentacion_no_se_marca_dos_veces():
    prs = [_pr(8, "lvega", "feat: TA-041 componentes", ["lvega"], ["README.md"])]
    pr = _por_numero(verificar_pull_requests(prs, TAREAS, REGISTRADOS))[8]
    assert pr["resultado"] == "solo_documentacion"
    assert pr["observaciones"] == [] or all("título del PR" not in o for o in pr["observaciones"])


def test_usuario_sin_vincular_se_nombra_como_tal():
    prs = [_pr(9, "desconocida", "TA-022", ["desconocida"], ["a.py"])]
    pr = _por_numero(verificar_pull_requests(prs, TAREAS, REGISTRADOS))[9]
    assert "sin vincular" in pr["autor"]


# -- Ruta -----------------------------------------------------------------------------

@pytest.fixture
def cliente():
    app = FastAPI()
    app.include_router(rutas.router)
    app.dependency_overrides[obtener_sesion] = lambda: None
    app.dependency_overrides[rutas.proyecto_del_docente] = lambda proyecto_id: proyecto_id
    return app


def _con_repo(monkeypatch, referencia):
    fuente = SimpleNamespace(referencia=referencia, estado="ok") if referencia else None
    monkeypatch.setattr(servicio, "consultar_fuente", lambda s, p, t, limite=None: (fuente, []))
    monkeypatch.setattr(servicio, "evidencias_del_proyecto", lambda s, p: TAREAS)
    monkeypatch.setattr(servicio, "integrantes_registrados", lambda s, p: REGISTRADOS)


def test_ruta_cruza_los_pr_con_las_tareas(cliente, monkeypatch):
    _con_repo(monkeypatch, "https://github.com/o/r.git")
    recibido = []

    def lector(repo):
        recibido.append(repo)
        return [_pr(1, "ana-t", "TA-022", ["ana-t"], ["corte.py"])], False

    cliente.dependency_overrides[rutas.obtener_lector_prs] = lambda: lector
    cuerpo = TestClient(cliente).get("/proyectos/1/pull-requests").json()
    assert recibido == ["o/r"]
    assert cuerpo["estado"] == "ok" and cuerpo["aviso"] is None
    assert cuerpo["resumen"]["respaldado"] == 1


def test_ruta_sin_enlace_de_github_no_consulta(cliente, monkeypatch):
    _con_repo(monkeypatch, "dataset:1")
    cliente.dependency_overrides[rutas.obtener_lector_prs] = lambda: (lambda repo: pytest.fail("no debe consultar"))
    assert TestClient(cliente).get("/proyectos/1/pull-requests").json()["estado"] == "no_disponible"


@pytest.mark.parametrize("error,texto", [
    (RateLimitError("límite"), "limitó"),
    (GitHubError("HTTP 404 al consultar"), "no encontró"),
    (GitHubError("Error de red"), "No se pudo consultar"),
])
def test_ruta_explica_los_fallos_de_github(cliente, monkeypatch, error, texto):
    _con_repo(monkeypatch, "o/r")

    def lector(repo):
        raise error

    cliente.dependency_overrides[rutas.obtener_lector_prs] = lambda: lector
    cuerpo = TestClient(cliente).get("/proyectos/1/pull-requests").json()
    assert cuerpo["estado"] == "fallo" and texto in cuerpo["mensaje"]


def test_cliente_lee_descripcion_commits_y_archivos(monkeypatch):
    from app.modulos.evidencias.adaptadores.github.cliente import GitHubClient

    respuestas = {
        "/repos/o/r/pulls": [{"number": 4, "title": "TA-022", "body": "Cierra TA-022", "user": {"login": "ana-t"},
                              "merged_at": "2026-11-20T10:00:00Z", "state": "closed", "created_at": "2026-11-19",
                              "html_url": "https://github.com/o/r/pull/4", "head": {"ref": "ta-022"}}],
        "/repos/o/r/pulls/4/commits": [{"sha": "abcdef123", "author": {"login": "ana-t"},
                                        "commit": {"message": "TA-022 corte\n\ndetalle"}, "parents": [{}]}],
        "/repos/o/r/pulls/4/files": [{"filename": "corte.py", "additions": 5, "deletions": 1}],
    }
    cliente = GitHubClient(token="t")
    monkeypatch.setattr(cliente, "_get", lambda ruta, params=None: (respuestas[ruta], {}))
    pr = cliente.pull_requests_detallados("o/r")[0]
    assert pr["estado"] == "fusionado" and pr["descripcion"] == "Cierra TA-022"
    assert pr["commits"] == [{"sha": "abcdef1", "autor": "ana-t", "mensaje": "TA-022 corte", "es_merge": False}]
    assert pr["archivos"] == [{"nombre": "corte.py", "adiciones": 5, "eliminaciones": 1}]
