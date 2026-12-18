# -*- coding: utf-8 -*-
"""Pruebas de caja blanca del motor de indicadores (componente crítico).

Cada prueba recorre un camino independiente del grafo de flujo de la función
(método del camino básico). El número de caminos coincide con la complejidad
ciclomática que reporta radon; la tabla de caminos está en
docs/pruebas/caja-blanca/README.md.
"""
from datetime import date, datetime, timezone

import pytest

from app.modulos.supervision.motor_indicadores import (
    ESTADO_SIN_CONFIRMAR,
    _parsear_corte,
    _tareas_al_corte,
    _vencida,
    parsear_fecha,
)

CORTE = datetime(2026, 11, 14, 4, 59, tzinfo=timezone.utc)  # 13/11/2026 23:59 en Lima


# -- parsear_fecha: V(G) = 9 --------------------------------------------------------

@pytest.mark.parametrize("camino,valor,kwargs,esperado", [
    ("C1 valor None", None, {}, None),
    ("C2 cadena vacía", "", {}, None),
    ("C3 datetime con zona", datetime(2026, 11, 13, 10, tzinfo=timezone.utc), {}, datetime(2026, 11, 13, 10, tzinfo=timezone.utc)),
    ("C4 datetime sin zona -> UTC", datetime(2026, 11, 13, 10), {}, datetime(2026, 11, 13, 10, tzinfo=timezone.utc)),
    ("C5 date -> inicio del día UTC", date(2026, 11, 13), {}, datetime(2026, 11, 13, tzinfo=timezone.utc)),
    ("C6 texto no ISO", "13/11/2026", {}, None),
    ("C7 texto con Z", "2026-11-13T10:00:00Z", {}, datetime(2026, 11, 13, 10, tzinfo=timezone.utc)),
    ("C8 solo fecha, fin de día", "2026-11-13", {"fin_de_dia": True},
     datetime(2026, 11, 13, 23, 59, 59, 999999, tzinfo=timezone.utc)),
    ("C9 solo fecha, inicio de día", "2026-11-13", {}, datetime(2026, 11, 13, tzinfo=timezone.utc)),
])
def test_parsear_fecha_caminos(camino, valor, kwargs, esperado):
    assert parsear_fecha(valor, **kwargs) == esperado, camino


# -- _parsear_corte: decisiones de validación -------------------------------------

def test_corte_valido_con_zona():
    assert _parsear_corte("2026-11-13T23:59:00-05:00") == CORTE


@pytest.mark.parametrize("camino,valor", [
    ("sin hora", "2026-11-13"),
    ("no ISO", "mañana"),
    ("sin zona horaria", "2026-11-13T23:59:00"),
])
def test_corte_invalido(camino, valor):
    with pytest.raises(ValueError):
        _parsear_corte(valor)


# -- _vencida: V(G) = 6 --------------------------------------------------------------

DIA = date(2026, 11, 13)


@pytest.mark.parametrize("camino,tarea,esperado", [
    ("C1 tarea en Listo", {"estado": "Listo", "fecha_limite": "2026-11-01"}, False),
    ("C2 sin confirmar al corte", {"estado": ESTADO_SIN_CONFIRMAR, "fecha_limite": "2026-11-01"}, False),
    ("C3 sin fecha límite", {"estado": "En curso", "fecha_limite": None}, False),
    ("C4 fecha límite como date", {"estado": "En curso", "fecha_limite": date(2026, 11, 1)}, True),
    ("C5 fecha límite inválida", {"estado": "En curso", "fecha_limite": "pronto"}, False),
    ("C6 límite el mismo día del corte", {"estado": "Sin empezar", "fecha_limite": "2026-11-13"}, False),
    ("C7 límite anterior al corte", {"estado": "Sin empezar", "fecha_limite": "2026-11-12"}, True),
])
def test_vencida_caminos(camino, tarea, esperado):
    assert _vencida(tarea, DIA) is esperado, camino


# -- _tareas_al_corte: V(G) = 11 ----------------------------------------------------

def _t(estado="Listo", editada="2026-11-10T10:00:00Z", creada=None, fuente="notion"):
    return {"fuente": fuente, "id_externo": "x", "estado": estado, "fecha": editada,
            "detalle": {"creada": creada} if creada else None}


@pytest.mark.parametrize("camino,evidencia,queda,estado_final", [
    ("C1 no es de Notion", _t(fuente="github"), False, None),
    ("C2 creada antes, editada antes", _t(creada="2026-10-01T00:00:00Z"), True, "Listo"),
    ("C3 creada después del corte", _t(creada="2026-11-20T00:00:00Z"), False, None),
    ("C4 creada antes, Listo editada después", _t(editada="2026-11-20T00:00:00Z", creada="2026-10-01T00:00:00Z"),
     True, ESTADO_SIN_CONFIRMAR),
    ("C5 creada antes, En curso editada después", _t("En curso", "2026-11-20T00:00:00Z", "2026-10-01T00:00:00Z"),
     True, "En curso"),
    ("C6 sin creada, editada antes", _t(), True, "Listo"),
    ("C7 sin creada, editada después", _t(editada="2026-11-20T00:00:00Z"), False, None),
    ("C8 sin creada ni edición", _t(editada=None), True, "Listo"),
])
def test_tareas_al_corte_caminos(camino, evidencia, queda, estado_final):
    resultado = _tareas_al_corte([evidencia], CORTE)
    assert (len(resultado) == 1) is queda, camino
    if queda:
        assert resultado[0]["estado"] == estado_final, camino


def test_tareas_al_corte_acepta_objetos_ademas_de_diccionarios():
    class Evidencia:  # misma forma que la dataclass del dominio
        def __init__(self):
            self.fuente, self.id_externo, self.estado = "notion", "y", "Listo"
            self.fecha, self.detalle = "2026-11-20T00:00:00Z", {"creada": "2026-10-01T00:00:00Z"}

    (unica,) = _tareas_al_corte([Evidencia()], CORTE)
    assert unica["estado"] == ESTADO_SIN_CONFIRMAR
