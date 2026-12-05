# -*- coding: utf-8 -*-
"""TA-007 · Adaptador real de Notion.

Implementa el puerto FuenteEvidencia (puertos.py) reutilizando el cliente
de EN-002. `referencia` es el enlace (o el id) de la base de tareas o de la
página que la contiene, por ejemplo la página de un grupo en el Notion del
docente. Se prueban los tokens configurados en orden (tokens_para_base): el
primero que ve la base es el que se usa.
"""
from __future__ import annotations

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


def _normalizar_tarea(tarea: dict, proyecto_id: int) -> EvidenciaNotion:
    return EvidenciaNotion(
        fuente="notion",
        id_externo=tarea["id"],
        autor=tarea.get("responsable"),  # None si la tarea no tiene responsable
        fecha=tarea.get("editada"),
        descripcion=_descripcion(tarea),
        proyecto_id=proyecto_id,
        estado=tarea.get("estado"),
        fecha_limite=tarea.get("fecha_limite"),
    )


class FuenteEvidenciaNotion:
    """Implementación real del puerto FuenteEvidencia para Notion.

    Puede lanzar NotionError / NotionAuthError; quien la use decide cómo
    manejarlo (ver agentes/agente_notion.py).
    """

    def __init__(self, limite_por_defecto: int | None = LIMITE_TAREAS):
        # El Agente Notion (TA-007) y la pestaña Notion piden pocas tareas; la
        # supervisión necesita todas para que I1–I3 sean del Backlog completo
        # (ver supervision/sources.py).
        self.limite_por_defecto = limite_por_defecto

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
        tareas = con_cada_token(base, lambda cliente: cliente.tareas(base, desde=desde, maximo=limite))
        return [_normalizar_tarea(t, proyecto_id) for t in tareas]
