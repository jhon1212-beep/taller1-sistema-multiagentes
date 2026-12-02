"""Avance por integrante a partir de la evidencia guardada del proyecto.

- Avance de cada integrante = tareas en «Listo» / tareas asignadas en Notion.
- Participación = parte de la evidencia del equipo (tareas, commits, documentos).
- Los nombres se unen solo si coinciden; un usuario de GitHub distinto queda aparte.
"""
from datetime import date, datetime, timezone

from app.modulos.evidencias.integrantes import avance_por_integrante

HOY = date(2026, 12, 2)
F = datetime(2026, 11, 20, tzinfo=timezone.utc)


def tarea(id_, autor, estado, limite=None):
    return {"fuente": "notion", "id_externo": id_, "autor": autor, "fecha": F,
            "descripcion": f"Tarea {id_}", "estado": estado,
            "fecha_limite": date.fromisoformat(limite) if limite else None, "tipo_archivo": None}


def commit(sha, autor):
    return {"fuente": "github", "id_externo": sha, "autor": autor, "fecha": F,
            "descripcion": f"commit {sha}", "estado": None, "fecha_limite": None, "tipo_archivo": None}


def documento(id_, autor):
    return {"fuente": "drive", "id_externo": id_, "autor": autor, "fecha": F,
            "descripcion": f"doc {id_}", "estado": None, "fecha_limite": None, "tipo_archivo": "application/pdf"}


EVIDENCIAS = [
    tarea("t1", "LUIS BENJAMIN REYES GUERRERO", "Listo", "2026-10-13"),
    tarea("t2", "LUIS BENJAMIN REYES GUERRERO", "Listo"),
    tarea("t3", "LUIS BENJAMIN REYES GUERRERO", "En curso", "2026-11-20"),
    tarea("t4", "JHON KEVIN CASTRO MENDEZ", "Sin empezar"),
    tarea("t5", "LUIS BENJAMIN REYES GUERRERO, JHON KEVIN CASTRO MENDEZ", "Listo"),
    tarea("t6", None, "Listo"),
    commit("a1", "jhon1212-beep"),
    commit("a2", "jhon1212-beep"),
    commit("a3", "Luis Reyes"),
    documento("d1", "Jhon Kevin Castro Mendez"),
]


def _por_nombre(resultado):
    return {i["nombre"]: i for i in resultado["integrantes"]}


def test_avance_de_tareas_por_integrante():
    r = _por_nombre(avance_por_integrante(EVIDENCIAS, hoy=HOY))
    luis = r["LUIS BENJAMIN REYES GUERRERO"]
    assert luis["tareas"] == {"asignadas": 4, "listas": 3, "en_curso": 1, "sin_empezar": 0,
                              "sin_estado": 0, "vencidas": 1}
    assert luis["avance_tareas_pct"] == 75.0
    kevin = r["JHON KEVIN CASTRO MENDEZ"]
    assert (kevin["tareas"]["asignadas"], kevin["tareas"]["listas"], kevin["avance_tareas_pct"]) == (2, 1, 50.0)


def test_los_nombres_se_unen_solo_si_coinciden():
    r = _por_nombre(avance_por_integrante(EVIDENCIAS, hoy=HOY))
    # «Luis Reyes» (GitHub) es parte del nombre completo de Notion: misma persona.
    assert r["LUIS BENJAMIN REYES GUERRERO"]["commits"] == 1
    assert r["LUIS BENJAMIN REYES GUERRERO"]["alias"] == ["Luis Reyes"]
    assert r["LUIS BENJAMIN REYES GUERRERO"]["fuentes"] == ["github", "notion"]
    # Un usuario de GitHub que no coincide con ningún nombre queda aparte.
    assert r["jhon1212-beep"]["commits"] == 2
    assert r["jhon1212-beep"]["avance_tareas_pct"] is None
    # Mayúsculas y tildes no importan.
    assert r["JHON KEVIN CASTRO MENDEZ"]["documentos"] == 1


def test_participacion_suma_cien_y_cuenta_las_tareas_compartidas():
    r = avance_por_integrante(EVIDENCIAS, hoy=HOY)
    assert r["totales"] == {"tareas": 6, "commits": 3, "documentos": 1, "tareas_sin_responsable": 1}
    assert round(sum(i["participacion_pct"] for i in r["integrantes"]), 0) == 100
    # Ordenados por participación, de mayor a menor.
    assert r["integrantes"][0]["nombre"] == "LUIS BENJAMIN REYES GUERRERO"


def test_integrante_registrado_sin_evidencia_aparece_en_cero():
    r = _por_nombre(avance_por_integrante(EVIDENCIAS, ["Henry Alain Mondragon Tirado", "Luis Reyes"], hoy=HOY))
    henry = r["Henry Alain Mondragon Tirado"]
    assert henry["registrado"] is True
    assert (henry["participacion_pct"], henry["avance_tareas_pct"]) == (0.0, None)
    assert r["LUIS BENJAMIN REYES GUERRERO"]["registrado"] is True


def test_apellido_solo_se_une_si_identifica_a_una_persona():
    r = _por_nombre(avance_por_integrante(
        [tarea("t1", "Castro", "Listo"), tarea("t2", "JHON KEVIN CASTRO MENDEZ", "Listo"),
         tarea("t3", "Jhon", "Listo")],
        ["Jhon Xavier Chavez Canaquiri", "Jhon Kevin Castro Mendez"], hoy=HOY))
    assert r["Jhon Kevin Castro Mendez"]["tareas"]["asignadas"] == 2
    # «Jhon» coincide con dos integrantes: no se adivina, queda aparte.
    assert r["Jhon"]["tareas"]["asignadas"] == 1


def test_resumen_trae_todo_lo_de_la_persona():
    luis = _por_nombre(avance_por_integrante(EVIDENCIAS, hoy=HOY))["LUIS BENJAMIN REYES GUERRERO"]
    assert [t["id"] for t in luis["resumen"]["tareas"]] == ["t1", "t3", "t2", "t5"]
    assert [c["sha"] for c in luis["resumen"]["commits"]] == ["a3"]
    assert luis["resumen"]["tareas"][1]["vencida"] is True


# -- rutas ------------------------------------------------------------------------------

def test_rutas_exigen_sesion():
    from fastapi.testclient import TestClient

    from app.main import app
    from app.modulos.autenticacion.adaptadores.falso import ServicioAutenticacionFalso
    from app.modulos.autenticacion.rutas import obtener_servicio_autenticacion

    app.dependency_overrides[obtener_servicio_autenticacion] = lambda: ServicioAutenticacionFalso()
    try:
        cliente = TestClient(app)
        assert cliente.get("/proyectos/1/integrantes").status_code == 401
    finally:
        app.dependency_overrides.pop(obtener_servicio_autenticacion, None)

