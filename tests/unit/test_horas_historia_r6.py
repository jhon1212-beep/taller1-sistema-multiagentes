"""Horas, puntos, adjuntos, avance, historia semanal y regla R6.

Todo es opcional: si la base de Notion no tiene esas columnas o páginas, las tareas
quedan sin esos datos y lo demás sigue igual.
"""
from datetime import date, datetime, timezone

from app.modulos.evidencias.adaptadores.notion import adaptador
from app.modulos.evidencias.adaptadores.notion.cliente import _extras, contenido_de_bloques
from app.modulos.evidencias.integrantes import avance_por_integrante
from app.modulos.supervision.motor_indicadores import evaluar_r6
from app.modulos.supervision.service import SupervisionService

F = datetime(2026, 10, 7, tzinfo=timezone.utc)
HOY = date(2026, 12, 4)


# -- lectura de Notion -----------------------------------------------------------------

def test_columnas_opcionales_de_la_tarea():
    props = {
        "SP": {"type": "number", "number": 1.5},
        "Horas estimadas": {"type": "rich_text", "rich_text": [{"plain_text": "6 h"}]},
        "Horas reales": {"type": "formula", "formula": {"number": 7}},
        "N° Fase": {"type": "select", "select": {"name": "Sprint 2"}},
        "Fecha Inicio": {"type": "date", "date": {"start": "2026-10-05"}},
        "Entregables": {"type": "files", "files": [{"name": "spike.pdf"}]},
    }
    assert _extras(props) == {"horas_estimadas": 6.0, "horas_reales": 7.0, "puntos": 1.5,
                              "fase": "Sprint 2", "fecha_inicio": "2026-10-05",
                              "adjuntos": [{"nombre": "spike.pdf", "origen": "columna"}]}


def test_sin_columnas_opcionales_no_se_inventa_nada():
    assert _extras({"Tareas": {"type": "title", "title": []}}) == {
        "horas_estimadas": None, "horas_reales": None, "puntos": None, "fase": None,
        "fecha_inicio": None, "adjuntos": []}


def _bloque(tipo, texto="", **extra):
    return {"type": tipo, "created_time": "2026-10-08T15:00:00.000Z", "created_by": {"id": "u1"},
            tipo: {"rich_text": [{"plain_text": texto}], **extra}}


def test_adjuntos_y_avance_de_la_pagina():
    bloques = [
        _bloque("paragraph", "Descripción de la tarea"),
        _bloque("heading_2", "Registro de avance"),
        _bloque("bulleted_list_item", "Investigué LangGraph (3 h)"),
        _bloque("paragraph", ""),
        {"type": "pdf", "created_time": "2026-10-09T10:00:00.000Z", "created_by": {"id": "u2"},
         "pdf": {"name": "comparativa.pdf", "caption": []}},
        _bloque("heading_2", "Referencias"),
        _bloque("paragraph", "No es avance"),
    ]
    contenido = contenido_de_bloques(bloques)
    assert [n["texto"] for n in contenido["avance"]] == ["Investigué LangGraph (3 h)"]
    assert contenido["adjuntos"] == [{"nombre": "comparativa.pdf", "origen": "pagina",
                                      "fecha": "2026-10-09T10:00:00.000Z", "autor_id": "u2"}]


class _ClienteFalso:
    def contenido_tarea(self, pagina_id):
        if pagina_id == "rota":
            raise RuntimeError("HTTP 502")
        return {"adjuntos": [{"nombre": "a.pdf", "origen": "pagina", "fecha": "2026-10-09", "autor_id": "u1"}],
                "avance": []}

    def nombre_usuario(self, usuario_id):
        return "Ana Torres"


def test_paginas_se_leen_solo_para_tareas_en_curso_o_listas_y_un_fallo_no_detiene():
    tareas = [{"id": "t1", "estado": "Listo"}, {"id": "rota", "estado": "En curso"},
              {"id": "t3", "estado": "Sin empezar"}]
    adaptador._agregar_contenido(_ClienteFalso(), tareas, maximo=10)
    assert tareas[0]["adjuntos"] == [{"nombre": "a.pdf", "origen": "pagina", "fecha": "2026-10-09",
                                      "autor": "Ana Torres"}]
    assert "adjuntos" not in tareas[1] and "adjuntos" not in tareas[2]


def test_detalle_guarda_el_plan_de_la_semana():
    detalle = adaptador._detalle({"fecha_inicio": "2026-10-05", "fecha_limite": "2026-10-09", "puntos": 1})
    assert detalle == {"puntos": 1, "fecha_inicio": "2026-10-05",
                       "plan": {"inicio": "2026-10-05", "fin": "2026-10-09"}}
    assert adaptador._detalle({"estado": "Listo"}) is None


# -- R6 -----------------------------------------------------------------------------------

def _tarea_notion(id_, estado, inicio, fin):
    from app.modulos.evidencias.dominio import EvidenciaNotion
    return EvidenciaNotion(fuente="notion", id_externo=id_, autor="Ana", fecha="2026-10-12",
                           descripcion=f"TA-0{id_} Tarea", proyecto_id=1, estado=estado,
                           fecha_limite=fin, detalle={"plan": {"inicio": inicio, "fin": fin}})


PREVIOS = {"1": {"inicio": "2026-10-05", "fin": "2026-10-09"},
           "2": {"inicio": "2026-10-12", "fin": "2026-10-16"},
           "3": {"inicio": "2026-10-05", "fin": "2026-10-09"}}


def test_r6_avisa_si_una_tarea_sin_terminar_pasa_a_una_semana_posterior():
    evidencias = [
        _tarea_notion("1", "En curso", "2026-10-12", "2026-10-16"),   # semana 1 -> 2: R6
        _tarea_notion("2", "Sin empezar", "2026-10-05", "2026-10-09"),  # se adelantó: vale
        _tarea_notion("3", "Listo", "2026-10-12", "2026-10-16"),      # terminada: no aplica
    ]
    alertas = evaluar_r6(evidencias, PREVIOS)
    assert [a["evidencia_ids"] for a in alertas] == [["1"]]
    assert alertas[0]["regla"] == "R6" and alertas[0]["origen_explicacion"] == "plantilla"
    assert "semana del 05/10" in alertas[0]["explicacion"] and "semana del 12/10" in alertas[0]["explicacion"]


def test_r6_sin_corte_anterior_no_avisa():
    assert evaluar_r6([_tarea_notion("1", "En curso", "2026-10-12", "2026-10-16")], {}) == []


class _RepoConPlanes:
    def __init__(self, falla=False):
        self.falla = falla

    def planes_guardados(self, proyecto_id):
        if self.falla:
            raise RuntimeError("sin base")
        return PREVIOS


def test_el_servicio_agrega_r6_y_si_falla_el_corte_sigue():
    final = {"evidencias": [_tarea_notion("1", "En curso", "2026-10-12", "2026-10-16")],
             "alertas": [{"regla": "R1"}]}
    con_r6 = SupervisionService(_RepoConPlanes())._con_r6(1, final)
    assert [a["regla"] for a in con_r6["alertas"]] == ["R1", "R6"]
    assert SupervisionService(_RepoConPlanes(falla=True))._con_r6(1, final) is final
    assert SupervisionService(object())._con_r6(1, final) is final


# -- integrantes: puntos, horas, documentos e historia ------------------------------------

def _tarea(id_, titulo, autor, estado, inicio, **detalle):
    return {"fuente": "notion", "id_externo": id_, "autor": autor, "fecha": F, "descripcion": titulo,
            "estado": estado, "fecha_limite": None, "tipo_archivo": None,
            "detalle": {"fecha_inicio": inicio, "plan": {"inicio": inicio, "fin": None}, **detalle}}


def _commit(sha, autor, mensaje, fecha):
    return {"fuente": "github", "id_externo": sha, "autor": autor, "fecha": fecha, "descripcion": mensaje,
            "estado": None, "fecha_limite": None, "tipo_archivo": None}


EVIDENCIAS = [
    _tarea("n1", "TA-001 Login", "Ana Torres", "Listo", "2026-10-05", puntos=2, horas_estimadas=6,
           horas_reales=8),
    _tarea("n2", "SP-001 Spike de LangGraph", "Ana Torres", "Listo", "2026-10-05", puntos=1,
           horas_estimadas=4, adjuntos=[{"nombre": "spike.pdf", "fecha": "2026-10-08T10:00:00Z",
                                         "autor": "Ana Torres"}],
           avance=[{"fecha": "2026-10-07T10:00:00Z", "texto": "Leí la documentación"}]),
    _tarea("n3", "TA-002 Registro", "Ana Torres", "En curso", "2026-10-12", puntos=3, horas_estimadas=10,
           plan_original={"inicio": "2026-10-05", "fin": None}),
    _commit("c1", "ana-dev", "TA-001 formulario de login", "2026-10-06T15:00:00Z"),
    _commit("c2", "ana-dev", "TA-001 corrige validación", "2026-10-07T15:00:00Z"),
]
REGISTRADOS = [{"nombre": "Ana Torres", "usuarios_github": "ana-dev"}]


def _ana():
    r = avance_por_integrante(EVIDENCIAS, REGISTRADOS, hoy=HOY, inicio_proyecto=date(2026, 10, 1))
    return r, r["integrantes"][0]


def test_documento_adjunto_respalda_un_spike():
    r, _ = _ana()
    spike = next(t for t in r["verificacion"]["tareas"] if t["codigo"] == "SP-1")
    assert spike["resultado"] == "con_documento"
    assert spike["mensaje"] == "Respaldada con 1 documento adjunto en la tarea de Notion, subido por Ana Torres."
    assert spike["evidencia"][0]["tipo"] == "adjunto"


def test_puntos_y_horas_por_integrante():
    _, ana = _ana()
    assert ana["puntos"] == {"asignadas": 6, "listas": 3, "respaldadas": 3, "tareas_con_dato": 3}
    assert ana["horas"] == {"asignadas": 20, "listas": 10, "respaldadas": 10, "tareas_con_dato": 3,
                            "reales": 8}
    assert ana["verificacion"]["respaldada"] == 1 and ana["verificacion"]["con_documento"] == 1


def test_sin_horas_en_la_base_el_dato_queda_vacio():
    r = avance_por_integrante([EVIDENCIAS[3]], REGISTRADOS, hoy=HOY)
    assert r["integrantes"][0]["horas"] is None and r["integrantes"][0]["puntos"] is None


def test_historia_semanal_cuenta_lo_planificado_y_lo_hecho():
    _, ana = _ana()
    s1, s2 = ana["historia"]
    assert (s1["desde"], s1["hasta"], s1["numero"]) == ("2026-10-05", "2026-10-11", 2)
    assert [t["tarea"] for t in s1["tareas"]] == ["TA-001 Login", "SP-001 Spike de LangGraph"]
    assert (s1["horas_planificadas"], s1["horas_reales"], s1["puntos_planificados"], s1["puntos_listos"]) == (10, 8, 3, 3)
    assert len(s1["commits"]) == 2 and len(s1["adjuntos"]) == 1 and len(s1["avance"]) == 1
    assert s1["relato"] == ("Planificó 2 tareas (10 h) y terminó 2; subió 2 commits y 1 adjunto en Notion; "
                            "escribió 1 nota de avance.")
    assert s2["tareas"][0]["postergada_desde"] == "2026-10-05"
