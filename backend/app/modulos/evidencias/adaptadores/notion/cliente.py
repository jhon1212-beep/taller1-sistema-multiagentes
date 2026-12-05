# -*- coding: utf-8 -*-
"""EN-002 / TA-007 · Cliente de la Notion API (solo lectura).

Usa la versión 2025-09-03: una base de datos contiene uno o más
data sources y las tareas se consultan en /data_sources/{id}/query
(hallazgo documentado en docs/sprint1/EN-002.md).

Sin dependencias externas: solo la librería estándar, igual que el
cliente de GitHub. Nunca incluye el token en los mensajes de error.
"""
from __future__ import annotations

import json
import os
import urllib.error
import urllib.request

from app.compartido.config import RAIZ  # noqa: F401  (carga el .env al importar)

API_URL = "https://api.notion.com/v1"
NOTION_VERSION = "2025-09-03"

PROP_TAREA = "Tarea"
PROP_RESPONSABLE = "Responsable"
PROP_ESTADO = "Estado"
PROP_FECHA_LIMITE = "Fecha límite"


class NotionError(Exception):
    """Fallo genérico de la API (red, 404, 500...). `status` es el código HTTP, si lo hubo."""

    def __init__(self, mensaje: str = "", status: int | None = None):
        super().__init__(mensaje)
        self.status = status


class NotionAuthError(NotionError):
    """Token inválido o sin acceso a la base (HTTP 401/403)."""


class NotionSinToken(NotionAuthError):
    """El servidor no tiene un token de Notion configurado para esta base."""


class NotionSinBase(NotionError):
    """El enlace es una página de Notion que no contiene ninguna base de datos."""


def es_sin_acceso(error: Exception) -> bool:
    """True si el error significa que este token no ve la base o la página.

    Notion responde 404 (object_not_found) cuando la integración no tiene
    acceso, igual que cuando el id no existe; 401/403 si el token no sirve.
    """
    return isinstance(error, NotionAuthError) or getattr(error, "status", None) == 404


def cargar_config() -> dict:
    """Lee NOTION_TOKEN y NOTION_DATABASE_ID del entorno (.env ya cargado)."""
    return {
        "token": os.getenv("NOTION_TOKEN", "").strip(),
        "database_id": os.getenv("NOTION_DATABASE_ID", "").strip(),
    }


def token_para_base(database_id: str) -> str:
    """Token de Notion para una base concreta.

    Una integración interna de Notion solo ve su propio espacio de trabajo. Si
    un equipo tiene su base en otro espacio, crea allí su integración y su
    token se registra en NOTION_TOKENS (JSON «id de base: token», sin guiones
    en el id). Las bases que no estén en NOTION_TOKENS usan NOTION_TOKEN.
    """
    por_base = os.getenv("NOTION_TOKENS", "").strip()
    if por_base:
        try:
            tokens = {k.replace("-", "").lower(): v for k, v in json.loads(por_base).items()}
        except (ValueError, AttributeError) as err:
            raise NotionError("NOTION_TOKENS debe ser un JSON {\"id de base\": \"token\"}.") from err
        token = tokens.get((database_id or "").replace("-", "").lower())
        if token:
            return str(token).strip()
    return cargar_config()["token"]


def tokens_para_base(database_id: str) -> list[str]:
    """Tokens a probar, en orden, para leer una base o una página.

    1. El token registrado para esa base en NOTION_TOKENS (si lo hay).
    2. NOTION_TOKEN (la integración del espacio del equipo).
    3. El resto de tokens de NOTION_TOKENS. Una clave que no sea un id de base
       (por ejemplo «docente») registra un token compartido: la integración del
       espacio del docente, conectada a la página del curso, ve las páginas de
       todos los grupos y sirve para cualquier enlace de ese espacio.
    """
    candidatos = [token_para_base(database_id), cargar_config()["token"]]
    por_base = os.getenv("NOTION_TOKENS", "").strip()
    if por_base:
        try:
            candidatos.extend(str(v) for v in json.loads(por_base).values())
        except (ValueError, AttributeError) as err:
            raise NotionError("NOTION_TOKENS debe ser un JSON {\"id de base\": \"token\"}.") from err
    vistos: list[str] = []
    for token in (t.strip() for t in candidatos if t):
        if token and token not in vistos:
            vistos.append(token)
    return vistos


# Bloques que pueden contener una base de datos dentro de una página (columnas,
# desplegables, avisos). No se entra a subpáginas: la base debe estar en la
# página que se registró.
_BLOQUES_CONTENEDORES = ("column_list", "column", "toggle", "callout", "synced_block", "quote")
_PALABRAS_BASE_TAREAS = ("backlog", "tareas", "tasks", "tablero", "sprint", "product backlog")
_MAX_PROFUNDIDAD = 4
_MAX_CONSULTAS_PAGINA = 40


class NotionClient:
    def __init__(self, token: str, api_url: str = API_URL, timeout: int = 20):
        self.token = (token or "").strip()
        self.api_url = api_url.rstrip("/")
        self.timeout = timeout

    # -- interno ----------------------------------------------------------
    def _request(self, metodo: str, ruta: str, cuerpo: dict | None = None) -> dict:
        if not self.token:
            raise NotionSinToken("Falta NOTION_TOKEN.")
        datos = json.dumps(cuerpo).encode("utf-8") if cuerpo is not None else None
        peticion = urllib.request.Request(
            f"{self.api_url}{ruta}",
            data=datos,
            method=metodo,
            headers={
                "Authorization": f"Bearer {self.token}",
                "Notion-Version": NOTION_VERSION,
                "Content-Type": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(peticion, timeout=self.timeout) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            if err.code in (401, 403):
                raise NotionAuthError(
                    f"Notion rechazó el acceso (HTTP {err.code}) en {ruta}.", err.code
                ) from err
            raise NotionError(f"HTTP {err.code} al consultar Notion en {ruta}.", err.code) from err
        except urllib.error.URLError as err:
            raise NotionError(f"Error de red al consultar Notion: {err.reason}") from err

    # -- endpoints --------------------------------------------------------
    def base(self, referencia_id: str) -> dict:
        """GET /databases/{id}. Si el id es de una página, busca la base de tareas dentro.

        Acepta el enlace de la base o el de la página del grupo (por ejemplo, la
        página de cada grupo en el Notion del docente). Devuelve la base tal como
        la entrega Notion, con «id», «title» y «data_sources».
        """
        try:
            return self._request("GET", f"/databases/{referencia_id}")
        except NotionAuthError:
            raise
        except NotionError as error:
            # 400: el id es de una página, no de una base. 404: no existe o esta
            # integración no ve la base; puede ser una página que sí ve.
            if error.status not in (400, 404):
                raise
            try:
                bases = self.bases_en_pagina(referencia_id)
            except NotionError:
                raise error from None
            if not bases:
                raise NotionSinBase(
                    "El enlace es una página de Notion sin ninguna base de datos de tareas."
                ) from None
            return self._request("GET", f"/databases/{elegir_base_de_tareas(bases)['id']}")

    def bases_en_pagina(self, pagina_id: str) -> list[dict]:
        """Bases de datos dentro de una página (incluidas las que están en columnas).

        Devuelve [{"id", "titulo"}] en el orden en que aparecen en la página.
        """
        bases: list[dict] = []
        consultas = 0
        pendientes = [(pagina_id, 0)]
        while pendientes and consultas < _MAX_CONSULTAS_PAGINA:
            bloque_id, profundidad = pendientes.pop(0)
            cursor = None
            while consultas < _MAX_CONSULTAS_PAGINA:
                ruta = f"/blocks/{bloque_id}/children?page_size=100"
                if cursor:
                    ruta += f"&start_cursor={cursor}"
                respuesta = self._request("GET", ruta)
                consultas += 1
                for hijo in respuesta.get("results", []):
                    tipo = hijo.get("type")
                    if tipo == "child_database":
                        bases.append({"id": hijo["id"],
                                      "titulo": (hijo.get("child_database") or {}).get("title", "")})
                    elif (tipo in _BLOQUES_CONTENEDORES and hijo.get("has_children")
                          and profundidad < _MAX_PROFUNDIDAD):
                        pendientes.append((hijo["id"], profundidad + 1))
                if not respuesta.get("has_more"):
                    break
                cursor = respuesta.get("next_cursor")
        return bases

    def contenido_tarea(self, pagina_id: str) -> dict:
        """Adjuntos y avance de la página de una tarea (primer nivel, hasta 100 bloques)."""
        respuesta = self._request("GET", f"/blocks/{pagina_id}/children?page_size=100")
        return contenido_de_bloques(respuesta.get("results", []))

    def nombre_usuario(self, usuario_id: str) -> str | None:
        """Nombre de un usuario de Notion (None si la integración no puede leerlo)."""
        try:
            return self._request("GET", f"/users/{usuario_id}").get("name")
        except NotionError:
            return None

    def data_source_id(self, database_id: str) -> str:
        """Id del primer data source de la base (o de la base de tareas de la página)."""
        fuentes = self.base(database_id).get("data_sources") or []
        if not fuentes:
            raise NotionError("La base de Notion no tiene data sources.")
        return fuentes[0]["id"]

    def propiedades(self, data_source_id: str) -> dict:
        """GET /data_sources/{id} -> columnas de la base ({nombre: {"type": ...}})."""
        return self._request("GET", f"/data_sources/{data_source_id}").get("properties", {})

    def tareas(self, database_id: str, desde: str | None = None,
               maximo: int | None = None) -> list[dict]:
        """POST /data_sources/{id}/query (paginado) -> tareas normalizadas."""
        ds_id = self.data_source_id(database_id)
        cuerpo: dict = {"page_size": min(maximo or 100, 100)}
        if desde:
            cuerpo["filter"] = {
                "timestamp": "last_edited_time",
                "last_edited_time": {"on_or_after": desde},
            }
        salida: list[dict] = []
        while True:
            respuesta = self._request("POST", f"/data_sources/{ds_id}/query", cuerpo)
            salida.extend(_normalizar_pagina(p) for p in respuesta.get("results", []))
            if maximo is not None and len(salida) >= maximo:
                return salida[:maximo]
            if not respuesta.get("has_more"):
                return salida
            cuerpo["start_cursor"] = respuesta["next_cursor"]


# Otras bases de Notion usan otros nombres de columna (por ejemplo, la plantilla
# en inglés: Name, Assignee, Status, Due). Primero se busca el nombre de
# nuestra base y sus equivalentes; si ninguno existe, la primera propiedad del
# tipo correcto. Así el agente lee la base de cualquier equipo.
NOMBRES_RESPONSABLE = (PROP_RESPONSABLE, "Responsables", "Asignado", "Asignados",
                       "Encargado", "Assignee", "Assignees", "Assign", "Owner", "Person")
NOMBRES_ESTADO = (PROP_ESTADO, "Estatus", "Status", "State")
NOMBRES_FECHA_LIMITE = (PROP_FECHA_LIMITE, "Fecha Fin", "Fecha limite", "Fecha de entrega",
                        "Vencimiento", "Fecha", "Due", "Due date", "Deadline", "End date", "Date")
# La plantilla del docente tiene dos fechas (Fecha Inicio y Fecha Fin). Si no hay
# una columna con nombre conocido, la fecha de inicio nunca se toma como límite.
_PALABRAS_INICIO = ("inicio", "start", "comienzo")

# Estados equivalentes a los 3 del modelo de datos (Sin empezar, En curso, Listo).
# Se comparan en minúsculas y sin tildes. Un estado desconocido queda en None.
ESTADOS = {
    "Listo": ("listo", "done", "complete", "completed", "completado", "completada",
              "terminado", "terminada", "hecho", "finalizado", "finalizada", "cerrado",
              "cerrada", "closed"),
    "En curso": ("en curso", "in progress", "doing", "en progreso", "en proceso",
                 "haciendo", "en revision", "in review", "review"),
    "Sin empezar": ("sin empezar", "not started", "to do", "todo", "to-do", "por hacer",
                    "pendiente", "backlog", "nuevo", "no iniciado"),
}


def _sin_tildes(texto: str) -> str:
    import unicodedata
    return "".join(c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn")


def normalizar_estado(nombre: str | None) -> str | None:
    """«Done», «In progress», «Por hacer»… -> «Listo», «En curso», «Sin empezar»."""
    if not nombre:
        return None
    clave = _sin_tildes(nombre).strip().lower()
    for canonico, sinonimos in ESTADOS.items():
        if clave in sinonimos:
            return canonico
    return None


def elegir_base_de_tareas(bases: list[dict]) -> dict:
    """Entre las bases de una página, la que parece el Backlog; si no, la primera."""
    for base in bases:
        titulo = _sin_tildes(base.get("titulo") or "").lower()
        if any(palabra in titulo for palabra in _PALABRAS_BASE_TAREAS):
            return base
    return bases[0]


def _propiedad(props: dict, nombres: tuple[str, ...], tipos: tuple[str, ...]) -> dict:
    """Propiedad por nombre preferido (sin distinguir mayúsculas) o, si no, por tipo."""
    por_nombre = {_sin_tildes(k).lower(): v for k, v in props.items()}
    for nombre in nombres:
        valor = por_nombre.get(_sin_tildes(nombre).lower())
        if valor is not None and valor.get("type", tipos[0]) in tipos:
            return valor
    for tipo in tipos:
        for valor in props.values():
            if valor.get("type") == tipo:
                return valor
    return {}


# Código de la tarea (por ejemplo «TA-022»): con él se buscan sus commits en GitHub.
# Solo por nombre: una columna de texto cualquiera no es un código.
NOMBRES_CODIGO = ("ID", "Código", "Codigo", "Cód", "Cod", "Clave", "Code", "Key")


def _propiedad_codigo(props: dict) -> dict:
    por_nombre = {_sin_tildes(k).lower(): v for k, v in props.items()}
    for nombre in NOMBRES_CODIGO:
        valor = por_nombre.get(_sin_tildes(nombre).lower())
        if valor is not None and valor.get("type") in ("rich_text", "unique_id", "formula", "select"):
            return valor
    return {}


def _codigo(props: dict) -> str | None:
    valor = _propiedad_codigo(props)
    tipo = valor.get("type")
    if tipo == "rich_text":
        texto = "".join(t.get("plain_text", "") for t in valor.get("rich_text", []))
    elif tipo == "unique_id":
        uid = valor.get("unique_id") or {}
        numero = uid.get("number")
        texto = f"{uid['prefix']}-{numero}" if uid.get("prefix") and numero is not None else ""
    elif tipo == "formula":
        texto = (valor.get("formula") or {}).get("string") or ""
    elif tipo == "select":
        texto = (valor.get("select") or {}).get("name") or ""
    else:
        texto = ""
    return texto.strip() or None


# Columnas opcionales para el control de horas y la historia semanal. Solo por
# nombre: si la base no las tiene, la tarea queda sin ese dato (no se inventa).
NOMBRES_HORAS_REALES = ("Horas reales", "Horas trabajadas", "Horas dedicadas", "Horas ejecutadas",
                        "Tiempo real", "Actual hours", "Hours spent", "Time spent")
NOMBRES_HORAS_ESTIMADAS = ("Horas estimadas", "Horas planificadas", "Horas plan", "Horas",
                           "Estimación (h)", "Estimacion (h)", "Estimated hours", "Hours")
NOMBRES_PUNTOS = ("SP", "Story points", "Story Points", "Puntos", "Puntos de historia", "Points")
NOMBRES_FASE = ("N° Fase", "Nº Fase", "Fase", "Sprint", "Semana", "Iteración", "Iteracion")


def _por_nombres(props: dict, nombres: tuple[str, ...]) -> tuple[str | None, dict]:
    por_nombre = {_sin_tildes(k).lower(): (k, v) for k, v in props.items()}
    for nombre in nombres:
        encontrado = por_nombre.get(_sin_tildes(nombre).lower())
        if encontrado is not None:
            return encontrado
    return None, {}


def _numero(valor: dict) -> float | None:
    tipo = valor.get("type")
    if tipo == "number":
        numero = valor.get("number")
    elif tipo == "formula":
        numero = (valor.get("formula") or {}).get("number")
    elif tipo == "rollup":
        numero = (valor.get("rollup") or {}).get("number")
    elif tipo in ("rich_text", "select"):
        texto = ("".join(t.get("plain_text", "") for t in valor.get("rich_text", []))
                 if tipo == "rich_text" else (valor.get("select") or {}).get("name") or "")
        try:
            numero = float(texto.strip().replace(",", ".").rstrip("hH ").strip())
        except ValueError:
            numero = None
    else:
        numero = None
    return float(numero) if isinstance(numero, (int, float)) else None


def _texto(valor: dict) -> str | None:
    tipo = valor.get("type")
    if tipo in ("select", "status"):
        return (valor.get(tipo) or {}).get("name")
    if tipo == "multi_select":
        return ", ".join(o.get("name", "") for o in valor.get("multi_select", [])) or None
    if tipo == "rich_text":
        return "".join(t.get("plain_text", "") for t in valor.get("rich_text", [])).strip() or None
    if tipo == "number" and valor.get("number") is not None:
        return str(valor["number"])
    return None


def _fecha_inicio(props: dict) -> tuple[str | None, str | None]:
    """(columna, fecha) de la primera fecha cuyo nombre dice inicio/start."""
    for nombre, valor in props.items():
        if valor.get("type") == "date" and any(p in _sin_tildes(nombre).lower() for p in _PALABRAS_INICIO):
            return nombre, (valor.get("date") or {}).get("start")
    return None, None


def _archivos_de_columnas(props: dict) -> list[dict]:
    """Archivos adjuntos en columnas de tipo Archivos (files) de la tarea."""
    salida = []
    for valor in props.values():
        if valor.get("type") == "files":
            for archivo in valor.get("files", []):
                nombre = archivo.get("name") or "archivo"
                salida.append({"nombre": nombre, "origen": "columna"})
    return salida


def _extras(props: dict) -> dict:
    """Datos opcionales de la tarea: horas, puntos, fase, fecha de inicio y adjuntos."""
    _, reales = _por_nombres(props, NOMBRES_HORAS_REALES)
    _, estimadas = _por_nombres(props, NOMBRES_HORAS_ESTIMADAS)
    _, puntos = _por_nombres(props, NOMBRES_PUNTOS)
    _, fase = _por_nombres(props, NOMBRES_FASE)
    _, inicio = _fecha_inicio(props)
    return {
        "horas_estimadas": _numero(estimadas),
        "horas_reales": _numero(reales),
        "puntos": _numero(puntos),
        "fase": _texto(fase),
        "fecha_inicio": inicio,
        "adjuntos": _archivos_de_columnas(props),
    }


# Bloques de una página que son archivos adjuntos.
_BLOQUES_ARCHIVO = ("file", "pdf", "image", "video", "audio")
_ENCABEZADOS = ("heading_1", "heading_2", "heading_3")
_BLOQUES_TEXTO = ("paragraph", "bulleted_list_item", "numbered_list_item", "to_do", "quote", "callout")


def _texto_rico(bloque: dict) -> str:
    contenido = bloque.get(bloque.get("type"), {}) or {}
    return "".join(t.get("plain_text", "") for t in contenido.get("rich_text", [])).strip()


def contenido_de_bloques(bloques: list[dict]) -> dict:
    """Adjuntos y avance escritos dentro de la página de una tarea.

    - Adjuntos: bloques de archivo, PDF, imagen, video o audio.
    - Avance: lo escrito bajo un encabezado que contenga «avance» (por ejemplo
      «Avance» o «Registro de avance»), hasta el siguiente encabezado. Cada
      línea lleva la fecha en que se creó el bloque en Notion.
    """
    adjuntos, avance = [], []
    en_avance = False
    for bloque in bloques:
        tipo = bloque.get("type")
        if tipo in _ENCABEZADOS:
            en_avance = "avance" in _sin_tildes(_texto_rico(bloque)).lower()
            continue
        if tipo in _BLOQUES_ARCHIVO:
            datos = bloque.get(tipo) or {}
            nombre = (datos.get("name")
                      or "".join(t.get("plain_text", "") for t in datos.get("caption", []))
                      or tipo)
            adjuntos.append({"nombre": nombre, "origen": "pagina", "fecha": bloque.get("created_time"),
                             "autor_id": (bloque.get("created_by") or {}).get("id")})
        elif en_avance and tipo in _BLOQUES_TEXTO:
            texto = _texto_rico(bloque)
            if texto:
                avance.append({"fecha": bloque.get("created_time"), "texto": texto[:500],
                               "autor_id": (bloque.get("created_by") or {}).get("id")})
    return {"adjuntos": adjuntos, "avance": avance}


def _fecha_limite(props: dict) -> dict:
    """Fecha límite por nombre conocido o, si no, la primera fecha que no sea de inicio."""
    por_nombre = {_sin_tildes(k).lower(): v for k, v in props.items()}
    for nombre in NOMBRES_FECHA_LIMITE:
        valor = por_nombre.get(_sin_tildes(nombre).lower())
        if valor is not None and valor.get("type", "date") == "date":
            return valor
    for nombre, valor in props.items():
        clave = _sin_tildes(nombre).lower()
        if valor.get("type") == "date" and not any(p in clave for p in _PALABRAS_INICIO):
            return valor
    return {}


def _responsable_como_texto(props: dict) -> list[str]:
    """Respaldo cuando el responsable no es de tipo Persona (selección o texto).

    Algunas bases guardan el responsable como una selección con el apellido. Solo
    se usa si la columna de tipo Persona no existe o está vacía.
    """
    claves = {_sin_tildes(n).lower() for n in NOMBRES_RESPONSABLE}
    for nombre, valor in props.items():
        clave = _sin_tildes(nombre).lower()
        if clave not in claves and not clave.startswith("responsable"):
            continue
        tipo = valor.get("type")
        if tipo == "select" and valor.get("select"):
            return [valor["select"].get("name")]
        if tipo == "multi_select":
            return [o.get("name") for o in valor.get("multi_select", []) if o.get("name")]
        if tipo == "rich_text":
            texto = "".join(t.get("plain_text", "") for t in valor.get("rich_text", [])).strip()
            if texto:
                return [texto]
    return []


def _normalizar_pagina(pagina: dict) -> dict:
    """Página de Notion -> dict plano con las 4 propiedades + fecha de edición."""
    props = pagina.get("properties", {})

    titulo_prop = props.get(PROP_TAREA) or _propiedad(props, (), ("title",))
    titulo = "".join(t.get("plain_text", "") for t in titulo_prop.get("title", []))

    personas = _propiedad(props, NOMBRES_RESPONSABLE, ("people",)).get("people", [])
    nombres = [p.get("name") for p in personas if p.get("name")] or _responsable_como_texto(props)
    # Para proponer el vínculo con GitHub y Drive. El correo solo llega si la
    # integración tiene permiso para leerlo; no se guarda ni se muestra.
    identidades = ([{"nombre": p["name"], "correo": (p.get("person") or {}).get("email")}
                    for p in personas if p.get("name")]
                   or [{"nombre": n, "correo": None} for n in nombres])

    estado_prop = _propiedad(props, NOMBRES_ESTADO, ("status", "select"))
    estado_crudo = (estado_prop.get("status") or estado_prop.get("select") or {}).get("name")

    fecha_prop = _fecha_limite(props)
    fecha_limite = (fecha_prop.get("date") or {}).get("start")

    return {
        "id": pagina.get("id"),
        "tarea": titulo,
        "codigo": _codigo(props),
        "responsable": ", ".join(nombres) if nombres else None,
        "estado": normalizar_estado(estado_crudo),
        "fecha_limite": fecha_limite,
        "editada": pagina.get("last_edited_time"),
        "creada": pagina.get("created_time"),
        "personas": identidades,
        **_extras(props),
    }


def _nombre_de(props: dict, valor: dict) -> str | None:
    """Nombre de la columna cuyo objeto es `valor` (el que eligió la búsqueda)."""
    return next((nombre for nombre, v in props.items() if v is valor), None)


def columnas_detectadas(props: dict) -> dict:
    """Qué columna de la base usa el sistema para cada dato.

    `props` son las columnas del data source ({nombre: {"type": ...}}). Aplica las
    mismas reglas que la lectura de cada tarea (_normalizar_pagina), para que la
    verificación del formulario muestre exactamente lo que leerán los agentes.
    """
    titulo = next((n for n, v in props.items() if v.get("type") == "title"), None)
    persona = _nombre_de(props, _propiedad(props, NOMBRES_RESPONSABLE, ("people",)))
    claves = {_sin_tildes(n).lower() for n in NOMBRES_RESPONSABLE}
    respaldo = next(
        (n for n, v in props.items()
         if n != persona
         and (_sin_tildes(n).lower() in claves or _sin_tildes(n).lower().startswith("responsable"))
         and v.get("type") in ("select", "multi_select", "rich_text")),
        None,
    )
    estado = _nombre_de(props, _propiedad(props, NOMBRES_ESTADO, ("status", "select")))
    fecha = _nombre_de(props, _fecha_limite(props))
    return {
        "tarea": titulo,
        "codigo": _nombre_de(props, _propiedad_codigo(props)),
        "puntos": _por_nombres(props, NOMBRES_PUNTOS)[0],
        "horas_estimadas": _por_nombres(props, NOMBRES_HORAS_ESTIMADAS)[0],
        "horas_reales": _por_nombres(props, NOMBRES_HORAS_REALES)[0],
        "fase": _por_nombres(props, NOMBRES_FASE)[0],
        "fecha_inicio": _fecha_inicio(props)[0],
        "responsable": persona,
        "responsable_respaldo": respaldo,
        "estado": estado,
        "fecha_limite": fecha,
    }
