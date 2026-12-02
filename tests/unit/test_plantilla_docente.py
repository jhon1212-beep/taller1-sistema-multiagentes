"""Lectura del Backlog con la plantilla de Notion que usa el docente en todos los grupos.

La plantilla tiene: Tareas (título), Responsable (persona), Status (selección con
Sin Empezar, En Proceso, Terminado y Closed), Fecha Inicio y Fecha Fin (fecha),
N° Fase, Fase, ID, SP y Criterios de aceptación. El sistema solo usa el título,
el responsable, el estado y la fecha límite (Fecha Fin); el resto se ignora.
"""
import pytest

from app.modulos.evidencias.adaptadores.notion.cliente import _normalizar_pagina, normalizar_estado
from app.modulos.supervision.motor_indicadores import calcular_indicadores, evaluar_reglas

CORTE = "2026-12-02T23:59:59-05:00"


def pagina_docente(status="Terminado", inicio="2026-10-12", fin="2026-10-13", personas=("Ana",)):
    """Página con las columnas de la plantilla del docente.

    Fecha Inicio va antes que Fecha Fin a propósito: el orden de las propiedades
    que devuelve Notion no está garantizado y no debe cambiar el resultado.
    """
    return {
        "id": "pagina-docente-1",
        "last_edited_time": "2026-11-25T15:00:00.000Z",
        "properties": {
            "Fecha Inicio": {"type": "date", "date": {"start": inicio} if inicio else None},
            "Status": {"type": "select", "select": {"name": status} if status else None},
            "N° Fase": {"type": "select", "select": {"name": "Sprint 1"}},
            "Fase": {"type": "select", "select": None},
            "Responsable": {"type": "people", "people": [{"name": n} for n in personas]},
            "SP": {"type": "number", "number": 1},
            "Criterios de aceptación": {"type": "rich_text", "rich_text": []},
            "Fecha Fin": {"type": "date", "date": {"start": fin} if fin else None},
            "ID": {"type": "rich_text", "rich_text": [{"plain_text": "HU-002 Registrar proyecto"}]},
            "Tareas": {"type": "title", "title": [{"plain_text": "Registrar proyecto académico"}]},
        },
    }


def test_la_fecha_limite_sale_de_fecha_fin_aunque_fecha_inicio_venga_primero():
    tarea = _normalizar_pagina(pagina_docente())
    assert tarea["tarea"] == "Registrar proyecto académico"
    assert tarea["responsable"] == "Ana"
    assert tarea["estado"] == "Listo"
    assert tarea["fecha_limite"] == "2026-10-13"


def test_sin_fecha_fin_no_se_usa_la_fecha_de_inicio():
    assert _normalizar_pagina(pagina_docente(fin=None))["fecha_limite"] is None


@pytest.mark.parametrize("status,esperado", [
    ("Sin Empezar", "Sin empezar"),
    ("En Proceso", "En curso"),
    ("Terminado", "Listo"),
    ("Closed", "Listo"),
    (None, None),
])
def test_estados_de_la_plantilla_del_docente(status, esperado):
    assert normalizar_estado(status) == esperado
    assert _normalizar_pagina(pagina_docente(status=status))["estado"] == esperado


def test_responsable_como_seleccion_se_lee_si_no_hay_persona():
    pagina = pagina_docente(personas=())
    pagina["properties"]["Responsable (texto)"] = {"type": "select", "select": {"name": "Castro"}}
    assert _normalizar_pagina(pagina)["responsable"] == "Castro"


def test_la_persona_tiene_prioridad_sobre_la_seleccion():
    pagina = pagina_docente(personas=("Luis",))
    pagina["properties"]["Responsable (texto)"] = {"type": "select", "select": {"name": "Reyes"}}
    assert _normalizar_pagina(pagina)["responsable"] == "Luis"


def _evidencia(tarea):
    return {"fuente": "notion", "id_externo": tarea["id"], "fecha": tarea["editada"],
            "estado": tarea["estado"], "fecha_limite": tarea["fecha_limite"],
            "autor": tarea["responsable"], "descripcion": tarea["tarea"], "proyecto_id": 1}


def test_tarea_sin_fecha_fin_no_genera_r1_ni_cuenta_como_vencida():
    sin_fecha = _evidencia(_normalizar_pagina(pagina_docente(status="Sin Empezar", fin=None)))
    assert calcular_indicadores([sin_fecha], CORTE)["I3"] == 0
    assert not [a for a in evaluar_reglas([sin_fecha], CORTE) if a["regla"] == "R1"]


def test_tarea_pendiente_con_fecha_fin_pasada_genera_r1():
    vencida = _evidencia(_normalizar_pagina(pagina_docente(status="Sin Empezar", fin="2026-11-20")))
    assert calcular_indicadores([vencida], CORTE)["I3"] == 1
    assert [a["regla"] for a in evaluar_reglas([vencida], CORTE)].count("R1") == 1
