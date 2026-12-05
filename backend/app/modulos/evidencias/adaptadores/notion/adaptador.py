# -*- coding: utf-8 -*-
"""TA-007 · Adaptador real de Notion.

Implementa el puerto FuenteEvidencia (puertos.py) reutilizando el cliente
de EN-002. `referencia` es el enlace (o el id) de la base de tareas o de la
página que la contiene, por ejemplo la página de un grupo en el Notion del
docente. Se prueban los tokens configurados en orden (tokens_para_base): el
primero que ve la base es el que se usa.
"""
from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor

from app.modulos.evidencias.adaptadores.notion.cliente import (  # noqa: F401
    NotionClient,
    NotionSinToken,
    cargar_config,  # se conserva: las pruebas lo reemplazan aquí
    es_sin_acceso,
    token_para_base,
    tokens_para_base,
)
from app.modulos.evidencias.referencias import base_notion
from app.modulos.evidencias.dominio import EvidenciaNotion

LIMITE_TAREAS = 20  # Criterio de aceptación de TA-007: las 20 tareas demo
_POR_DEFECTO = object()


def con_cada_token(base: str, operacion):
    """Ejecuta `operacion(cliente)` con cada token hasta que uno tenga acceso.

    Si ningún token ve la base, se lanza el error del último intento (sin el
    token en el mensaje). Otros errores (red, 5xx) se lanzan de inmediato.
    """
    tokens = tokens_para_base(base)
    if not tokens:
        tokens = [cargar_config()["token"]] if cargar_config()["token"] else []
    if not tokens:
        raise NotionSinToken("Falta NOTION_TOKEN.")
    ultimo_error: Exception | None = None
    for token in tokens:
        try:
            return operacion(NotionClient(token=token))
        except Exception as error:  # noqa: BLE001 - se decide abajo si se reintenta
            if not es_sin_acceso(error):
                raise
            ultimo_error = error
    raise ultimo_error


def _descripcion(tarea: dict) -> str:
    """Título de la tarea, precedido de su código si la base tiene columna ID.

    El código («TA-022») es lo que el equipo escribe en sus commits; guardarlo con
    el título permite verificar en GitHub lo que el tablero da por hecho
    (evidencias/integrantes.py).
    """
    titulo = (tarea.get("tarea") or "").strip()
    codigo = (tarea.get("codigo") or "").strip()
    if codigo and not titulo.upper().startswith(codigo.upper()):
        return f"{codigo} {titulo}".strip()
    return titulo


_CAMPOS_DETALLE = ("horas_estimadas", "horas_reales", "puntos", "fase", "fecha_inicio")


def _detalle(tarea: dict) -> dict | None:
    """Datos opcionales de la tarea (horas, puntos, fase, plan, adjuntos y avance).

    `plan` es la semana planificada (inicio y fin) en este corte: con ella se
    detecta si una tarea sin terminar se pasó a una semana posterior (R6).
    """
    detalle = {c: tarea.get(c) for c in _CAMPOS_DETALLE if tarea.get(c) is not None}
    if tarea.get("creada"):
        # Con la fecha de creación, un corte pasado sabe qué tareas ya existían.
        detalle["creada"] = tarea["creada"]
    if tarea.get("fecha_inicio") or tarea.get("fecha_limite"):
        detalle["plan"] = {"inicio": tarea.get("fecha_inicio"), "fin": tarea.get("fecha_limite")}
    for lista in ("adjuntos", "avance"):
        if tarea.get(lista):
            detalle[lista] = tarea[lista]
    return detalle or None


def _normalizar_tarea(tarea: dict, proyecto_id: int) -> EvidenciaNotion:
    return EvidenciaNotion(
        detalle=_detalle(tarea),
        fuente="notion",
        id_externo=tarea["id"],
        autor=tarea.get("responsable"),  # None si la tarea no tiene responsable
        fecha=tarea.get("editada"),
        descripcion=_descripcion(tarea),
        proyecto_id=proyecto_id,
        estado=tarea.get("estado"),
        fecha_limite=tarea.get("fecha_limite"),
    )


def _agregar_contenido(cliente, tareas: list[dict], maximo: int) -> None:
    """Lee los adjuntos y el avance de las páginas de las tareas en curso o listas.

    Cuesta una consulta por tarea, así que se hacen en paralelo (4 a la vez, dentro
    del límite de Notion) y hasta `maximo` tareas. Si una página falla, esa tarea
    sigue sin adjuntos: nunca se pierde el corte por esto.
    """
    elegidas = [t for t in tareas if t.get("estado") in ("Listo", "En curso")][:maximo]
    if not elegidas:
        return

    def una(tarea):
        try:
            return tarea, cliente.contenido_tarea(tarea["id"])
        except Exception:  # noqa: BLE001 - una página ilegible no detiene el corte
            return tarea, None

    with ThreadPoolExecutor(max_workers=4) as hilos:
        resultados = list(hilos.map(una, elegidas))

    nombres: dict[str, str | None] = {}
    for tarea, contenido in resultados:
        if not contenido:
            continue
        for item in contenido["adjuntos"] + contenido["avance"]:
            usuario = item.pop("autor_id", None)
            if usuario:
                if usuario not in nombres:
                    nombres[usuario] = cliente.nombre_usuario(usuario)
                if nombres[usuario]:
                    item["autor"] = nombres[usuario]
        tarea["adjuntos"] = (tarea.get("adjuntos") or []) + contenido["adjuntos"]
        tarea["avance"] = contenido["avance"]


class FuenteEvidenciaNotion:
    """Implementación real del puerto FuenteEvidencia para Notion.

    Puede lanzar NotionError / NotionAuthError; quien la use decide cómo
    manejarlo (ver agentes/agente_notion.py).
    """

    def __init__(self, limite_por_defecto: int | None = LIMITE_TAREAS, leer_paginas: bool = False,
                 maximo_paginas: int = 120):
        # El Agente Notion (TA-007) y la pestaña Notion piden pocas tareas; la
        # supervisión necesita todas para que I1–I3 sean del Backlog completo
        # (ver supervision/sources.py).
        self.limite_por_defecto = limite_por_defecto
        # La supervisión además lee adjuntos y avance de cada página (sources.py).
        self.leer_paginas = leer_paginas
        self.maximo_paginas = maximo_paginas

    def obtener_evidencias(
        self,
        referencia: str,
        proyecto_id: int,
        *,
        limite: int | None = _POR_DEFECTO,  # type: ignore[assignment]
        desde: str | None = None,
    ) -> list[EvidenciaNotion]:
        if limite is _POR_DEFECTO:
            limite = self.limite_por_defecto
        base = base_notion(referencia)

        def leer(cliente):
            tareas = cliente.tareas(base, desde=desde, maximo=limite)
            if self.leer_paginas:
                _agregar_contenido(cliente, tareas, self.maximo_paginas)
            return tareas

        tareas = con_cada_token(base, leer)
        return [_normalizar_tarea(t, proyecto_id) for t in tareas]
