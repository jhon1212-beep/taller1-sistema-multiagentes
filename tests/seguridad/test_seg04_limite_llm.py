"""SEG-04 · Límite de peticiones al modelo de lenguaje (Gemini).

Comprueba que el sistema no puede agotar ni saturar la cuota del plan gratuito:
espera mínima entre solicitudes, una sola solicitud por proyecto y corte, ningún
reintento ante un 429 y respaldo con la plantilla. Usa un LLM simulado: no gasta cuota.
"""
from __future__ import annotations

import json
import re

import pytest

pytest.importorskip("langgraph")
from langsmith import tracing_context

from app.modulos.evidencias.adaptadores.dataset import FuenteEvidenciaDataset
from app.modulos.supervision.adaptadores.gemini import DEFAULT_MIN_INTERVAL_SECONDS, GeminiExplanationGenerator
from app.modulos.supervision.adaptadores.plantilla import GeneradorExplicacionPlantilla
from app.modulos.supervision.adaptadores.resilient import RATE_LIMIT, ResilientExplanationGenerator
from app.modulos.supervision.grafo.supervisor import build_supervisor_graph, build_supervisor_input, to_consolidated_report

CORTE = "2026-10-12T23:59:59-05:00"
REF = {"github": "r", "notion": "n", "drive": "d"}


class LLM:
    def __init__(self, error=None):
        self.error, self.llamadas = error, 0

    def invoke(self, prompt):
        self.llamadas += 1
        if self.error:
            raise self.error
        n = int(re.search(r"exactly (\d+) strings", prompt).group(1))
        return type("R", (), {"text": json.dumps([f"t{i}" for i in range(n)])})()


class Error429(Exception):
    status_code = 429


class Reloj:
    def __init__(self):
        self.t, self.esperas = 1000.0, []

    def __call__(self):
        return self.t

    def dormir(self, s):
        self.esperas.append(s); self.t += s


@pytest.fixture(autouse=True)
def _sin_trazas():
    with tracing_context(enabled=False):
        yield


def corte(explicador, proyecto=2):
    fuentes = {n: FuenteEvidenciaDataset(fuente=n) for n in REF}
    grafo = build_supervisor_graph(fuentes, explainer=explicador)
    return to_consolidated_report(grafo.invoke(build_supervisor_input(proyecto, CORTE, REF)))


def test_seg04_intervalo_minimo_de_13_s_entre_solicitudes():
    reloj = Reloj()
    gen = GeminiExplanationGenerator(LLM(), sleep=reloj.dormir, clock=reloj)
    for _ in range(3):
        gen.generar_lote([{"regla": "R1", "fuente": "notion", "evidencia_ids": ["t"]}], CORTE)
        reloj.t += 1  # el siguiente corte llega 1 s después
    assert DEFAULT_MIN_INTERVAL_SECONDS == 13.0
    assert len(reloj.esperas) == 2 and all(abs(e - 12.0) < 1e-6 for e in reloj.esperas)


def test_seg04_una_sola_solicitud_por_proyecto_y_corte():
    llm = LLM()
    informe = corte(GeminiExplanationGenerator(llm, min_interval_seconds=0))
    assert len(informe["alertas"]) == 7 and llm.llamadas == 1


def test_seg04_ante_429_no_reintenta_y_usa_la_plantilla():
    llm = LLM(error=Error429("429 RESOURCE_EXHAUSTED"))
    res = ResilientExplanationGenerator(GeminiExplanationGenerator(llm, min_interval_seconds=0),
                                        GeneradorExplicacionPlantilla())
    informe = corte(res)
    assert llm.llamadas == 1, "no debe reintentar contra una cuota agotada"
    assert {a["origen_explicacion"] for a in informe["alertas"]} == {"plantilla"}
    assert all(a["explicacion"] for a in informe["alertas"])
    assert {f["motivo"] for f in res.fallbacks} == {RATE_LIMIT}


def test_seg04_cuota_diaria_agotada_en_57_proyectos_no_deja_alertas_sin_texto():
    """Simula el corte diario de 57 proyectos con cuota de 20 solicitudes por día."""
    class Cuota(LLM):
        def invoke(self, prompt):
            if self.llamadas >= 20:
                self.llamadas += 1
                raise Error429("quota exceeded")
            return super().invoke(prompt)
    llm = Cuota()
    res = ResilientExplanationGenerator(GeminiExplanationGenerator(llm, min_interval_seconds=0),
                                        GeneradorExplicacionPlantilla())
    sin_texto, origen = 0, {"gemini": 0, "plantilla": 0}
    for _ in range(57):
        for a in corte(res)["alertas"]:
            sin_texto += not a["explicacion"]; origen[a["origen_explicacion"]] += 1
    assert sin_texto == 0
    assert origen["gemini"] == 20 * 7 and origen["plantilla"] == 37 * 7


def test_seg04_el_cliente_real_no_reintenta_por_su_cuenta(monkeypatch):
    capturado = {}

    class Falso:
        def __init__(self, **kw):
            capturado.update(kw)

    import langchain_google_genai
    monkeypatch.setattr(langchain_google_genai, "ChatGoogleGenerativeAI", Falso)
    GeminiExplanationGenerator._create_llm("gemini-test", "clave-falsa")
    assert capturado["max_retries"] == 0 and capturado["timeout"] == 60 and capturado["temperature"] == 0


@pytest.mark.xfail(strict=True, reason="HALLAZGO SEG-04-H1: solo /health tiene límite (5/min); "
                   "/auth/login y POST /consolidacion no limitan peticiones, lo que permite "
                   "fuerza bruta de contraseñas y gastar la cuota de Gemini con cortes repetidos.")
def test_seg04_hallazgo_login_limita_intentos_fallidos():
    from fastapi.testclient import TestClient
    from app.main import app
    from app.modulos.autenticacion.adaptadores.memoria import RepositorioDocentesMemoria
    from app.modulos.autenticacion.rutas import obtener_servicio_autenticacion
    from app.modulos.autenticacion.servicio import ServicioAutenticacionReal

    app.dependency_overrides[obtener_servicio_autenticacion] = lambda: ServicioAutenticacionReal(
        RepositorioDocentesMemoria(), "s" * 40)
    try:
        cliente = TestClient(app)
        codigos = [cliente.post("/auth/login", json={"correo": "x@demo.test", "password": "mala"}).status_code
                   for _ in range(15)]
    finally:
        app.dependency_overrides.pop(obtener_servicio_autenticacion, None)
    assert 429 in codigos
