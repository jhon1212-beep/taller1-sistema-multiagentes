# -*- coding: utf-8 -*-
"""Verificación del enlace de Notion desde el formulario del proyecto (HU-002).

Antes de guardar, el docente puede comprobar que el sistema ve la base de tareas
del enlace que pegó (de la base o de la página del grupo), qué columna usará para
cada dato y qué le falta a la base. Usa los mismos tokens y las mismas reglas que
el Agente Notion, así que lo que se muestra es lo que leerá la supervisión.
"""
from __future__ import annotations

from app.modulos.evidencias.adaptadores.notion.adaptador import con_cada_token
from app.modulos.evidencias.adaptadores.notion.cliente import (
    NotionAuthError,
    NotionError,
    NotionSinBase,
    columnas_detectadas,
    es_sin_acceso,
)
from app.modulos.evidencias.referencias import base_notion

MAX_TAREAS_VERIFICACION = 500

SIN_ACCESO = (
    "El sistema no tiene acceso a este enlace. En Notion, abre la página o la base, "
    "menú «…» → Conexiones, y agrega la integración del sistema (o la del docente, "
    "si la página está en su espacio)."
)


def verificar_enlace(enlace: str) -> dict:
    """Comprueba el enlace y describe la base de tareas que se leerá.

    Siempre devuelve un dict con «ok»; si ok es False, «motivo» es uno de
    sin_acceso, sin_base, sin_token o error, y «mensaje» explica qué hacer.
    """
    referencia = base_notion(enlace)

    def leer(cliente):
        base = cliente.base(referencia)
        fuentes = base.get("data_sources") or []
        if not fuentes:
            raise NotionError("La base de Notion no tiene data sources.")
        propiedades = cliente.propiedades(fuentes[0]["id"])
        tareas = cliente.tareas(base["id"], maximo=MAX_TAREAS_VERIFICACION)
        return base, propiedades, tareas

    try:
        base, propiedades, tareas = con_cada_token(referencia, leer)
    except NotionSinBase as error:
        return {"ok": False, "motivo": "sin_base", "mensaje": str(error)}
    except NotionAuthError as error:
        if "NOTION_TOKEN" in str(error):
            return {"ok": False, "motivo": "sin_token",
                    "mensaje": "El servidor no tiene configurada ninguna integración de Notion."}
        return {"ok": False, "motivo": "sin_acceso", "mensaje": SIN_ACCESO}
    except NotionError as error:
        if es_sin_acceso(error):
            return {"ok": False, "motivo": "sin_acceso", "mensaje": SIN_ACCESO}
        return {"ok": False, "motivo": "error",
                "mensaje": f"No se pudo consultar Notion: {error}"}

    columnas = columnas_detectadas(propiedades)
    return {
        "ok": True,
        "base_id": base.get("id"),
        "titulo": "".join(t.get("plain_text", "") for t in base.get("title") or []) or "(sin título)",
        "es_pagina": (base.get("id") or "").replace("-", "") != referencia.replace("-", ""),
        "tareas": len(tareas),
        "columnas": columnas,
        "avisos": avisos(columnas, tareas),
        "personas": [{"nombre": p["nombre"], "tareas": p["tareas"]} for p in personas_de(tareas)],
    }


def personas_de(tareas: list[dict]) -> list[dict]:
    """Responsables distintos de la base, con cuántas tareas tiene cada uno.

    Incluye el correo (si Notion lo entrega) para proponer el vínculo; quien
    responde al navegador lo quita.
    """
    por_nombre: dict[str, dict] = {}
    for tarea in tareas:
        for persona in tarea.get("personas") or []:
            item = por_nombre.setdefault(persona["nombre"], {"nombre": persona["nombre"],
                                                             "correo": None, "tareas": 0})
            item["tareas"] += 1
            item["correo"] = item["correo"] or persona.get("correo")
    return sorted(por_nombre.values(), key=lambda p: (-p["tareas"], p["nombre"].lower()))


def avisos(columnas: dict, tareas: list[dict]) -> list[str]:
    """Lo que le falta a la base para que los indicadores y las reglas salgan completos."""
    salida: list[str] = []
    if not tareas:
        salida.append("La base no tiene tareas todavía.")
    if columnas["estado"] is None:
        salida.append("No hay una columna de estado (Status/Estado): I1 e I2 no se podrán calcular.")
    if columnas["fecha_limite"] is None:
        salida.append("No hay una columna de fecha límite (por ejemplo «Fecha Fin»): "
                      "no se detectarán tareas vencidas (I3 y R1).")
    if columnas.get("codigo") is None:
        salida.append("No hay una columna de código (por ejemplo «ID» con TA-022): solo se podrán "
                      "verificar en GitHub las tareas cuyo título empiece con su código.")
    if columnas["responsable"] is None and columnas["responsable_respaldo"] is None:
        salida.append("No hay una columna de responsable: las tareas quedarán sin responsable.")
    elif columnas["responsable"] is None:
        salida.append(f"El responsable se lee de «{columnas['responsable_respaldo']}» (texto); "
                      "con una columna de tipo Persona el nombre coincide con el usuario de Notion.")
    if tareas:
        sin_estado = sum(1 for t in tareas if not t.get("estado"))
        sin_fecha = sum(1 for t in tareas if not t.get("fecha_limite"))
        sin_responsable = sum(1 for t in tareas if not t.get("responsable"))
        if columnas["estado"] and sin_estado:
            salida.append(f"{sin_estado} tarea(s) sin estado reconocido.")
        if columnas["fecha_limite"] and sin_fecha:
            salida.append(f"{sin_fecha} tarea(s) sin fecha límite.")
        if sin_responsable and (columnas["responsable"] or columnas["responsable_respaldo"]):
            salida.append(f"{sin_responsable} tarea(s) sin responsable.")
    if len(tareas) >= MAX_TAREAS_VERIFICACION:
        salida.append(f"Se revisaron las primeras {MAX_TAREAS_VERIFICACION} tareas.")
    return salida
