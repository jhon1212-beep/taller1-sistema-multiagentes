"""Notion con el enlace de cualquier grupo: página o base, y varios tokens.

- El enlace puede ser la base de tareas o la página que la contiene (la página
  de cada grupo en el Notion del docente); la base se busca dentro de la página,
  también dentro de columnas.
- Se prueban los tokens configurados en orden: el del equipo (NOTION_TOKEN) y
  los de NOTION_TOKENS, incluido uno compartido (por ejemplo, el del docente).
- El formulario puede verificar el enlace antes de guardar el proyecto.
- La supervisión lee el Backlog completo; el Agente Notion sigue pidiendo 20.
"""
import pytest
from fastapi.testclient import TestClient

from app.modulos.evidencias.adaptadores.notion import adaptador
from app.modulos.evidencias.adaptadores.notion.cliente import (
    NotionAuthError,
    NotionClient,
    NotionError,
    NotionSinBase,
    columnas_detectadas,
    elegir_base_de_tareas,
    tokens_para_base,
)
from app.modulos.evidencias.notion_verificacion import verificar_enlace

PAGINA_GRUPO = "3d91628afbd480a9af8bee26fde98f63"
BASE_BACKLOG = "2731628a-fbd4-83ee-858f-01c654c59c90"

ESQUEMA_DOCENTE = {
    "Tareas": {"type": "title"},
    "Fecha Inicio": {"type": "date"},
    "Status": {"type": "select"},
    "N° Fase": {"type": "select"},
    "Responsable": {"type": "people"},
    "Fecha Fin": {"type": "date"},
    "SP": {"type": "number"},
    "ID": {"type": "rich_text"},
}


@pytest.fixture(autouse=True)
def sin_tokens(monkeypatch):
    monkeypatch.delenv("NOTION_TOKEN", raising=False)
    monkeypatch.delenv("NOTION_TOKENS", raising=False)


# -- tokens ---------------------------------------------------------------------

def test_orden_de_tokens_base_registrada_equipo_y_compartidos(monkeypatch):
    monkeypatch.setenv("NOTION_TOKEN", "token-equipo")
    monkeypatch.setenv("NOTION_TOKENS", '{"docente": "token-docente", "%s": "token-grupo-x"}' % PAGINA_GRUPO)
    assert tokens_para_base(PAGINA_GRUPO) == ["token-grupo-x", "token-equipo", "token-docente"]
    assert tokens_para_base("ffffffffffffffffffffffffffffffff") == [
        "token-equipo", "token-docente", "token-grupo-x"]


def test_sin_tokens_la_lista_queda_vacia():
    assert tokens_para_base(PAGINA_GRUPO) == []


def test_si_el_primer_token_no_ve_la_base_se_usa_el_siguiente(monkeypatch):
    monkeypatch.setenv("NOTION_TOKEN", "token-equipo")
    monkeypatch.setenv("NOTION_TOKENS", '{"docente": "token-docente"}')
    usados = []

    def operacion(cliente):
        usados.append(cliente.token)
        if cliente.token == "token-equipo":
            raise NotionError("HTTP 404 al consultar Notion en /databases/x.", 404)
        return "ok"

    assert adaptador.con_cada_token(PAGINA_GRUPO, operacion) == "ok"
    assert usados == ["token-equipo", "token-docente"]


def test_un_error_de_red_no_prueba_otros_tokens(monkeypatch):
    monkeypatch.setenv("NOTION_TOKEN", "token-equipo")
    monkeypatch.setenv("NOTION_TOKENS", '{"docente": "token-docente"}')
    usados = []

    def operacion(cliente):
        usados.append(cliente.token)
        raise NotionError("HTTP 502 al consultar Notion.", 502)

    with pytest.raises(NotionError):
        adaptador.con_cada_token(PAGINA_GRUPO, operacion)
    assert usados == ["token-equipo"]


def test_si_ningun_token_ve_la_base_se_informa_sin_acceso(monkeypatch):
    monkeypatch.setenv("NOTION_TOKEN", "token-equipo")

    def operacion(cliente):
        raise NotionAuthError("Notion rechazó el acceso (HTTP 403).", 403)

    with pytest.raises(NotionAuthError):
        adaptador.con_cada_token(PAGINA_GRUPO, operacion)


# -- página del grupo -> base de tareas -----------------------------------------

def _cliente_con_respuestas(monkeypatch, respuestas: dict):
    cliente = NotionClient(token="x")
    llamadas = []

    def request(metodo, ruta, cuerpo=None):
        llamadas.append(ruta)
        clave = ruta.split("?")[0]
        respuesta = respuestas.get(clave)
        if isinstance(respuesta, Exception):
            raise respuesta
        if respuesta is None:
            raise NotionError(f"HTTP 404 al consultar Notion en {ruta}.", 404)
        return respuesta

    monkeypatch.setattr(cliente, "_request", request)
    return cliente, llamadas


def test_pagina_del_grupo_encuentra_el_backlog_dentro_de_columnas(monkeypatch):
    cliente, llamadas = _cliente_con_respuestas(monkeypatch, {
        f"/databases/{PAGINA_GRUPO}": NotionError("HTTP 400 al consultar Notion.", 400),
        f"/blocks/{PAGINA_GRUPO}/children": {"results": [
            {"id": "c0", "type": "callout", "has_children": False},
            {"id": "cl", "type": "column_list", "has_children": True},
            {"id": "pg", "type": "child_page", "has_children": True},
        ]},
        "/blocks/cl/children": {"results": [
            {"id": "col1", "type": "column", "has_children": True},
            {"id": "col2", "type": "column", "has_children": True},
        ]},
        "/blocks/col1/children": {"results": [
            {"id": "equipo-db", "type": "child_database", "child_database": {"title": "Team Scrum"}},
        ]},
        "/blocks/col2/children": {"results": [
            {"id": BASE_BACKLOG, "type": "child_database", "child_database": {"title": "Backlog"}},
            {"id": "ceremonias-db", "type": "child_database", "child_database": {"title": "Ceremonias"}},
        ]},
        f"/databases/{BASE_BACKLOG}": {"id": BASE_BACKLOG, "data_sources": [{"id": "ds-backlog"}]},
    })

    assert cliente.data_source_id(PAGINA_GRUPO) == "ds-backlog"
    # No entra a subpáginas: solo a la página registrada y sus columnas.
    assert "/blocks/pg/children" not in [r.split("?")[0] for r in llamadas]


def test_enlace_directo_de_la_base_no_recorre_la_pagina(monkeypatch):
    cliente, llamadas = _cliente_con_respuestas(monkeypatch, {
        f"/databases/{BASE_BACKLOG}": {"id": BASE_BACKLOG, "data_sources": [{"id": "ds-1"}]},
    })
    assert cliente.data_source_id(BASE_BACKLOG) == "ds-1"
    assert llamadas == [f"/databases/{BASE_BACKLOG}"]


def test_pagina_sin_bases_da_un_mensaje_claro(monkeypatch):
    cliente, _ = _cliente_con_respuestas(monkeypatch, {
        f"/databases/{PAGINA_GRUPO}": NotionError("HTTP 400", 400),
        f"/blocks/{PAGINA_GRUPO}/children": {"results": [{"id": "p", "type": "paragraph"}]},
    })
    with pytest.raises(NotionSinBase):
        cliente.base(PAGINA_GRUPO)


def test_sin_acceso_a_la_pagina_se_conserva_el_404_original(monkeypatch):
    cliente, _ = _cliente_con_respuestas(monkeypatch, {})
    with pytest.raises(NotionError) as error:
        cliente.base(PAGINA_GRUPO)
    assert error.value.status == 404
    assert not isinstance(error.value, NotionSinBase)


def test_sin_nombre_conocido_se_elige_la_primera_base():
    assert elegir_base_de_tareas([{"id": "a", "titulo": "Equipo"}, {"id": "b", "titulo": "Notas"}])["id"] == "a"
    assert elegir_base_de_tareas([{"id": "a", "titulo": "Equipo"}, {"id": "b", "titulo": "Product Backlog"}])["id"] == "b"


# -- columnas detectadas ----------------------------------------------------------

def test_columnas_de_la_plantilla_del_docente():
    assert columnas_detectadas(ESQUEMA_DOCENTE) == {
        "tarea": "Tareas", "codigo": "ID", "puntos": "SP", "horas_estimadas": None, "horas_reales": None,
        "fase": "N° Fase", "fecha_inicio": "Fecha Inicio",
        "responsable": "Responsable", "responsable_respaldo": None,
        "estado": "Status", "fecha_limite": "Fecha Fin",
    }


def test_columnas_con_responsable_como_texto_y_sin_fecha_fin():
    esquema = {"Tarea": {"type": "title"}, "Responsable (texto)": {"type": "select"},
               "Estado": {"type": "select"}, "Fecha inicio": {"type": "date"}}
    assert columnas_detectadas(esquema) == {
        "tarea": "Tarea", "codigo": None, "puntos": None, "horas_estimadas": None, "horas_reales": None,
        "fase": None, "fecha_inicio": "Fecha inicio",
        "responsable": None, "responsable_respaldo": "Responsable (texto)",
        "estado": "Estado", "fecha_limite": None,
    }


# -- verificación del formulario ----------------------------------------------------

def _pagina(estado="Terminado", fin="2026-10-13", personas=("Ana",)):
    return {
        "id": "t1", "last_edited_time": "2026-11-25T15:00:00.000Z",
        "properties": {
            "Tareas": {"type": "title", "title": [{"plain_text": "Registrar proyecto"}]},
            "Status": {"type": "select", "select": {"name": estado} if estado else None},
            "Responsable": {"type": "people", "people": [{"name": n} for n in personas]},
            "Fecha Fin": {"type": "date", "date": {"start": fin} if fin else None},
        },
    }


def _notion_falso(monkeypatch, paginas, acceso_por_token=None):
    monkeypatch.setenv("NOTION_TOKEN", "token-equipo")
    monkeypatch.setenv("NOTION_TOKENS", '{"docente": "token-docente"}')
    acceso = {"token-equipo": True} if acceso_por_token is None else acceso_por_token

    def request(self, metodo, ruta, cuerpo=None):
        ruta = ruta.replace(BASE_BACKLOG.replace("-", ""), BASE_BACKLOG)
        if not acceso.get(self.token):
            raise NotionError("HTTP 404 al consultar Notion.", 404)
        if ruta.startswith(f"/databases/{PAGINA_GRUPO}"):
            raise NotionError("HTTP 400", 400)
        if ruta.startswith(f"/blocks/{PAGINA_GRUPO}/children"):
            return {"results": [{"id": BASE_BACKLOG, "type": "child_database",
                                 "child_database": {"title": "Backlog"}}]}
        if ruta.startswith(f"/databases/{BASE_BACKLOG}"):
            return {"id": BASE_BACKLOG, "title": [{"plain_text": "Backlog"}],
                    "data_sources": [{"id": "ds-1"}]}
        if ruta == "/data_sources/ds-1":
            return {"properties": ESQUEMA_DOCENTE}
        if ruta == "/data_sources/ds-1/query":
            return {"results": paginas, "has_more": False}
        raise AssertionError(ruta)

    monkeypatch.setattr(NotionClient, "_request", request)


def test_verificar_la_pagina_del_grupo_describe_el_backlog(monkeypatch):
    _notion_falso(monkeypatch, [_pagina(), _pagina(estado=None, fin=None)])
    resultado = verificar_enlace(f"https://app.notion.com/p/waltercueva/G12-Agentes-{PAGINA_GRUPO}")
    assert resultado["ok"] is True
    assert resultado["titulo"] == "Backlog"
    assert resultado["es_pagina"] is True
    assert resultado["tareas"] == 2
    assert resultado["columnas"]["fecha_limite"] == "Fecha Fin"
    assert "1 tarea(s) sin estado reconocido." in resultado["avisos"]
    assert "1 tarea(s) sin fecha límite." in resultado["avisos"]


def test_verificar_usa_el_token_compartido_si_el_del_equipo_no_ve_la_pagina(monkeypatch):
    _notion_falso(monkeypatch, [_pagina()], {"token-docente": True})
    assert verificar_enlace(f"https://www.notion.so/{PAGINA_GRUPO}")["ok"] is True


def test_verificar_sin_acceso_explica_como_conectar_la_integracion(monkeypatch):
    _notion_falso(monkeypatch, [], {})
    resultado = verificar_enlace(f"https://www.notion.so/{PAGINA_GRUPO}")
    assert resultado["ok"] is False
    assert resultado["motivo"] == "sin_acceso"
    assert "Conexiones" in resultado["mensaje"]
    assert "token" not in resultado["mensaje"].lower()


def test_verificar_sin_tokens_configurados():
    resultado = verificar_enlace(f"https://www.notion.so/{PAGINA_GRUPO}")
    assert (resultado["ok"], resultado["motivo"]) == (False, "sin_token")


def test_ruta_de_verificacion_exige_sesion_y_responde_el_resultado(monkeypatch):
    from app.main import app
    from app.modulos.autenticacion.adaptadores.falso import ServicioAutenticacionFalso
    from app.modulos.autenticacion.rutas import docente_actual, obtener_servicio_autenticacion

    cliente = TestClient(app)
    app.dependency_overrides[obtener_servicio_autenticacion] = lambda: ServicioAutenticacionFalso()
    try:
        assert cliente.post("/fuentes/notion/verificar", json={"enlace": "x"}).status_code == 401
        _notion_falso(monkeypatch, [_pagina()])
        app.dependency_overrides[docente_actual] = lambda: 1
        respuesta = cliente.post("/fuentes/notion/verificar",
                                 json={"enlace": f"https://www.notion.so/{BASE_BACKLOG.replace('-', '')}"})
    finally:
        app.dependency_overrides.pop(docente_actual, None)
        app.dependency_overrides.pop(obtener_servicio_autenticacion, None)
    assert respuesta.status_code == 200
    assert respuesta.json()["ok"] is True
    assert respuesta.json()["es_pagina"] is False


# -- cuántas tareas se leen ------------------------------------------------------------

def test_el_agente_notion_sigue_pidiendo_20_y_la_supervision_el_backlog_completo(monkeypatch):
    from app.modulos.supervision.sources import build_source_adapters

    monkeypatch.setenv("NOTION_TOKEN", "token-equipo")
    pedidos = []
    monkeypatch.setattr(NotionClient, "tareas",
                        lambda self, base, desde=None, maximo=None: pedidos.append(maximo) or [])

    adaptador.FuenteEvidenciaNotion().obtener_evidencias(BASE_BACKLOG, 1)
    pytest.importorskip("google.auth")
    build_source_adapters("real")["notion"].obtener_evidencias(BASE_BACKLOG, 1)
    adaptador.FuenteEvidenciaNotion().obtener_evidencias(BASE_BACKLOG, 1, limite=None)
    assert pedidos == [20, 500, None]


# -- código de la tarea (columna ID) ------------------------------------------------

def test_el_codigo_de_la_columna_id_va_delante_del_titulo():
    from app.modulos.evidencias.adaptadores.notion.adaptador import _normalizar_tarea
    from app.modulos.evidencias.adaptadores.notion.cliente import _normalizar_pagina

    pagina = _pagina()
    pagina["properties"]["ID"] = {"type": "rich_text", "rich_text": [{"plain_text": "TA-022"}]}
    tarea = _normalizar_pagina(pagina)
    assert tarea["codigo"] == "TA-022"
    assert _normalizar_tarea(tarea, 1).descripcion == "TA-022 Registrar proyecto"


def test_el_codigo_no_se_repite_si_el_titulo_ya_lo_tiene():
    from app.modulos.evidencias.adaptadores.notion.adaptador import _normalizar_tarea

    tarea = {"id": "t1", "tarea": "TA-022 Registrar proyecto", "codigo": "TA-022"}
    assert _normalizar_tarea(tarea, 1).descripcion == "TA-022 Registrar proyecto"


def test_codigo_de_tipo_id_unico_de_notion():
    from app.modulos.evidencias.adaptadores.notion.cliente import _codigo

    assert _codigo({"ID": {"type": "unique_id", "unique_id": {"prefix": "TA", "number": 7}}}) == "TA-7"
    # Una columna de texto con otro nombre no se toma como código.
    assert _codigo({"Notas": {"type": "rich_text", "rich_text": [{"plain_text": "TA-1"}]}}) is None


def test_aviso_si_la_base_no_tiene_columna_de_codigo():
    from app.modulos.evidencias.notion_verificacion import avisos

    columnas = columnas_detectadas({k: v for k, v in ESQUEMA_DOCENTE.items() if k != "ID"})
    assert any("columna de código" in a for a in avisos(columnas, [{"estado": "Listo", "responsable": "Ana"}]))
    assert not any("columna de código" in a for a in avisos(columnas_detectadas(ESQUEMA_DOCENTE), []))
