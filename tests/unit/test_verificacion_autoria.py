"""Verificación de lo declarado en Notion contra GitHub y Drive.

- El usuario de GitHub se une al integrante solo si se registró como suyo.
- Cada tarea en «Listo» se busca por su código en los commits y documentos, y se
  compara el autor con el responsable de Notion.
"""
from datetime import date, datetime, timezone

from app.modulos.evidencias.integrantes import (
    avance_por_integrante,
    codigo_de_tarea,
    codigos_en,
)

HOY = date(2026, 12, 4)
F = datetime(2026, 11, 20, tzinfo=timezone.utc)


def tarea(id_, titulo, autor, estado="Listo"):
    return {"fuente": "notion", "id_externo": id_, "autor": autor, "fecha": F, "descripcion": titulo,
            "estado": estado, "fecha_limite": None, "tipo_archivo": None}


def commit(sha, autor, mensaje):
    return {"fuente": "github", "id_externo": sha, "autor": autor, "fecha": F, "descripcion": mensaje,
            "estado": None, "fecha_limite": None, "tipo_archivo": None}


def documento(id_, autor, nombre):
    return {"fuente": "drive", "id_externo": id_, "autor": autor, "fecha": F, "descripcion": nombre,
            "estado": None, "fecha_limite": None, "tipo_archivo": "application/pdf"}


REGISTRADOS = [
    {"nombre": "Castro Mendez Jhon Kevin", "usuarios_github": "jhonk16"},
    {"nombre": "Chávez Canaquiri Jhon Xavier", "usuarios_github": "jhon1212-beep, jhon17"},
    {"nombre": "Reyes Guerrero Luis Benjamin", "usuarios_github": None},
    {"nombre": "Mondragón Tirado Henry Alain", "usuarios_github": "@henrymondra23"},
]

EVIDENCIAS = [
    tarea("n1", "TA-022 Corte diario", "Castro"),
    tarea("n2", "TA-023 Indicadores", "Chávez"),
    tarea("n3", "TA-030 Reintentos", "Mondragón"),
    tarea("n4", "Revisar README", "Reyes"),
    tarea("n5", "TA-031 Pruebas", "Reyes"),
    tarea("n6", "TA-040 Diagramas", None),
    tarea("n7", "TA-041 Pendiente", "Castro", estado="En curso"),
    tarea("n8", "DO-005 Acta", "Mondragón"),
    commit("c1", "jhonk16", "TA-22: corte diario con reintento"),
    commit("c2", "Luis Reyes", "TA-023 indicadores I1-I4"),
    commit("c3", "jhon17", "Merge pull request #9 from x/TA-030-reintentos"),
    commit("c4", "Luis Reyes", "TA-031 pruebas de integración"),
    commit("c5", "jhon1212-beep", "TA-031 ajuste menor"),
    commit("c6", "Claude Code", "TA-040 diagramas C4"),
    documento("d1", "Henry Alain Mondragon Tirado", "DO-005 Acta de conformidad.pdf"),
]


def _resultado():
    return avance_por_integrante(EVIDENCIAS, REGISTRADOS, hoy=HOY)


def _por_codigo(r):
    return {t["codigo"]: t for t in r["verificacion"]["tareas"]}


def test_codigos_se_comparan_sin_ceros():
    assert codigo_de_tarea("TA-022 Corte diario") == "TA-22"
    assert codigo_de_tarea("[HU-4] Login") == "HU-4"
    assert codigo_de_tarea("Fase 1 del proyecto") is None
    assert codigo_de_tarea("EN-UI-001 Hoja de estilos") == "EN-UI-1"
    assert codigos_en("TA-22 y ta-023, e2e-api, UTF8") == {"TA-22", "TA-23"}
    assert "TA-22" in codigos_en("Merge pull request #5 from x/cierre-TA-022")


def test_el_usuario_de_github_registrado_se_une_al_integrante():
    r = {i["nombre"]: i for i in _resultado()["integrantes"]}
    kevin = r["Castro Mendez Jhon Kevin"]
    assert kevin["commits"] == 1 and kevin["usuarios_github"] == ["jhonk16"]
    assert kevin["autores_github"] == ["jhonk16"]
    xavier = r["Chávez Canaquiri Jhon Xavier"]
    assert xavier["commits"] == 2  # dos cuentas registradas: jhon1212-beep y jhon17
    assert "jhonk16" not in r and "jhon17" not in r


def test_usuario_sin_vincular_se_avisa():
    r = _resultado()
    assert r["github_sin_vincular"] == [{"usuario": "Claude Code", "commits": 1}]


def test_respaldada_por_el_responsable():
    t = _por_codigo(_resultado())["TA-22"]
    assert t["resultado"] == "respaldada"
    assert t["mensaje"].startswith("Hecha por el responsable: 1 evidencia")


def test_subida_por_otro_integrante():
    t = _por_codigo(_resultado())["TA-23"]
    assert t["resultado"] == "subida_por_otro"
    assert t["mensaje"] == ("No está hecho por el integrante asignado (Chávez Canaquiri Jhon Xavier), "
                            "pero está subido por Reyes Guerrero Luis Benjamin.")


def test_solo_aparece_en_un_merge_de_otra_persona():
    t = _por_codigo(_resultado())["TA-30"]
    assert t["resultado"] == "solo_integracion"
    assert "Chávez Canaquiri Jhon Xavier" in t["mensaje"]


def test_documento_de_drive_cuenta_como_entregable():
    assert _por_codigo(_resultado())["DO-5"]["resultado"] == "respaldada"


def test_sin_evidencia_y_sin_codigo():
    r = _resultado()
    sin_codigo = [t for t in r["verificacion"]["tareas"] if t["resultado"] == "sin_codigo"]
    assert [t["tarea"] for t in sin_codigo] == ["Revisar README"]
    evidencias = EVIDENCIAS + [tarea("n9", "TA-050 Piloto", "Castro")]
    t = _por_codigo(avance_por_integrante(evidencias, REGISTRADOS, hoy=HOY))["TA-50"]
    assert t["resultado"] == "sin_evidencia"
    assert t["mensaje"].startswith("No está lo dicho por Castro Mendez Jhon Kevin ni en ningún "
                                   "entregable de otro compañero")


def test_respaldada_con_aporte_de_otro():
    t = _por_codigo(_resultado())["TA-31"]
    assert t["resultado"] == "respaldada"
    assert "También aportó Chávez Canaquiri Jhon Xavier" in t["mensaje"]


def test_tarea_sin_responsable_y_usuario_sin_vincular():
    t = _por_codigo(_resultado())["TA-40"]
    assert t["resultado"] == "sin_responsable"
    assert "Claude Code (usuario de GitHub sin vincular)" in t["mensaje"]


def test_solo_se_verifican_las_tareas_en_listo():
    r = _resultado()
    assert "TA-41" not in _por_codigo(r)
    assert r["verificacion"]["resumen"]["listas"] == 7


def test_resumen_por_integrante():
    r = {i["nombre"]: i for i in _resultado()["integrantes"]}
    xavier = r["Chávez Canaquiri Jhon Xavier"]["verificacion"]
    assert (xavier["listas"], xavier["subida_por_otro"]) == (1, 1)
    luis = r["Reyes Guerrero Luis Benjamin"]["verificacion"]
    assert (luis["respaldada"], luis["sin_codigo"], luis["subidas_para_otros"]) == (1, 1, 1)


def test_usuario_repetido_en_dos_integrantes_no_se_une():
    registrados = [{"nombre": "Ana Torres", "usuarios_github": "dev1"},
                   {"nombre": "Luis Paz", "usuarios_github": "dev1"}]
    r = avance_por_integrante([commit("c1", "dev1", "x")], registrados, hoy=HOY)
    assert r["github_sin_vincular"] == [{"usuario": "dev1", "commits": 1}]


def test_sigue_aceptando_nombres_simples():
    r = avance_por_integrante(EVIDENCIAS, ["Castro Mendez Jhon Kevin"], hoy=HOY)
    assert any(u["usuario"] == "jhonk16" for u in r["github_sin_vincular"])


def test_responsables_con_y_se_separan_y_no_vuelven_ambiguo_el_apellido():
    evidencias = [tarea("a", "RN-001 Secretos", "Reyes y Castro"), tarea("b", "TA-001 Otra", "Castro"),
                  tarea("c", "TA-002 Otra", "Castro")]
    r = {i["nombre"]: i for i in avance_por_integrante(evidencias, REGISTRADOS, hoy=HOY)["integrantes"]}
    assert r["Castro Mendez Jhon Kevin"]["tareas"]["asignadas"] == 3
    assert r["Reyes Guerrero Luis Benjamin"]["tareas"]["asignadas"] == 1
    assert "Castro" not in r and "Reyes y Castro" not in r


def test_autor_de_git_con_coma_cuenta_un_solo_commit():
    evidencias = [commit("c1", "Reyes Guerrero, Luis Benjamin", "TA-001 algo")]
    r = {i["nombre"]: i for i in avance_por_integrante(evidencias, REGISTRADOS, hoy=HOY)["integrantes"]}
    assert r["Reyes Guerrero Luis Benjamin"]["commits"] == 1
