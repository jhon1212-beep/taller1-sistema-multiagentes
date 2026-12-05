# -*- coding: utf-8 -*-
"""Corte con fecha pasada: las tareas existen por su creación, no por su última edición."""
from app.modulos.supervision.motor_indicadores import calcular_indicadores, evaluar_reglas


def _tarea(id_, estado, editada, creada=None, limite=None):
    return {"fuente": "notion", "id_externo": id_, "estado": estado, "fecha": editada,
            "fecha_limite": limite, "detalle": {"creada": creada} if creada else None}


CORTE = "2026-11-13T23:59:00-05:00"


def test_tareas_editadas_despues_del_corte_siguen_contando():
    tareas = [
        _tarea("a", "Listo", "2026-11-10T10:00:00Z", creada="2026-10-01T10:00:00Z"),
        _tarea("b", "Listo", "2026-11-20T10:00:00Z", creada="2026-10-01T10:00:00Z"),   # lista después
        _tarea("c", "En curso", "2026-11-25T10:00:00Z", creada="2026-10-02T10:00:00Z"),
        _tarea("d", "Sin empezar", "2026-11-26T10:00:00Z", creada="2026-11-20T10:00:00Z"),  # aún no existía
    ]
    ind = calcular_indicadores(tareas, CORTE)
    # Existían a, b y c; solo «a» consta como lista ese día (b se editó después).
    assert ind["I1"] == 33.33 and ind["I2"] == 66.67


def test_sin_fecha_de_creacion_se_mantiene_el_criterio_anterior():
    tareas = [_tarea("a", "Listo", "2026-11-10T10:00:00Z"), _tarea("b", "Listo", "2026-11-20T10:00:00Z")]
    assert calcular_indicadores(tareas, CORTE)["I1"] == 100.0


def test_tarea_sin_confirmar_no_genera_vencida():
    tareas = [_tarea("b", "Listo", "2026-11-20T10:00:00Z", creada="2026-10-01T10:00:00Z", limite="2026-11-05")]
    assert calcular_indicadores(tareas, CORTE)["I3"] == 0
    assert not [a for a in evaluar_reglas(tareas, CORTE) if a["regla"] in ("R1", "R2")]


def test_tarea_pendiente_hoy_con_limite_vencido_cuenta_en_i3():
    tareas = [_tarea("c", "En curso", "2026-11-25T10:00:00Z", creada="2026-10-01T10:00:00Z", limite="2026-11-05")]
    assert calcular_indicadores(tareas, CORTE)["I3"] == 1
