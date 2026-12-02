# -*- coding: utf-8 -*-
"""Avance por integrante a partir de la evidencia guardada del proyecto.

Los integrantes salen de la propia evidencia (responsables de Notion, autores de
GitHub y editores de Drive) y de los integrantes registrados en el proyecto. Para
cada uno se calcula:

- avance de sus tareas: tareas en «Listo» / tareas que tiene asignadas en Notion;
- participación: cuánta de la evidencia del equipo (tareas + commits + documentos)
  es suya;
- el detalle de todo lo que hizo (para la opción «Resumen»).

Los nombres solo se unen cuando coinciden: «Luis Reyes» y «LUIS BENJAMIN REYES
GUERRERO» son la misma persona (todas las palabras del nombre corto están en el
largo), pero un usuario de GitHub como «jhon1212-beep» se muestra aparte, porque
no hay forma segura de saber a quién corresponde. No se adivina: es mejor mostrar
dos filas que atribuirle a alguien el trabajo de otro.
"""
from __future__ import annotations

import re
import unicodedata
from datetime import date, datetime

SIN_RESPONSABLE = "Sin responsable"
_IGNORAR = {"", "desconocido", "sin responsable"}


def _palabras(nombre: str) -> frozenset[str]:
    sin_tildes = "".join(c for c in unicodedata.normalize("NFD", nombre or "")
                         if unicodedata.category(c) != "Mn")
    return frozenset(p for p in re.split(r"[^a-z0-9]+", sin_tildes.lower()) if p)


def _misma_persona(a: frozenset[str], b: frozenset[str]) -> bool:
    """Mismas palabras, o todas las del nombre corto dentro del largo.

    Un nombre de una sola palabra (por ejemplo, el apellido «Castro») solo se une
    si tiene al menos 4 letras; además, quien llama exige que coincida con una
    sola persona.
    """
    if a == b:
        return True
    corto, largo = (a, b) if len(a) <= len(b) else (b, a)
    if not corto or not corto <= largo:
        return False
    return len(corto) >= 2 or len(next(iter(corto))) >= 4


def _nombres(autor: str | None) -> list[str]:
    """Una tarea de Notion puede tener varios responsables («Ana, Luis»)."""
    return [n.strip() for n in (autor or "").split(",") if n.strip().lower() not in _IGNORAR]


def _iso(valor) -> str | None:
    if isinstance(valor, (datetime, date)):
        return valor.isoformat()
    return valor


def _pct(parte: int, total: int) -> float | None:
    return round(100 * parte / total, 1) if total else None


class _Grupo:
    def __init__(self, nombre: str):
        self.nombre = nombre
        self.palabras = _palabras(nombre)
        self.alias: set[str] = {nombre}
        self.fuentes: set[str] = set()
        self.registrado = False
        self.tareas: list[dict] = []
        self.commits: list[dict] = []
        self.documentos: list[dict] = []

    def absorber(self, nombre: str) -> None:
        self.alias.add(nombre)
        palabras = _palabras(nombre)
        if len(palabras) > len(self.palabras):  # se muestra el nombre más completo
            self.nombre, self.palabras = nombre, palabras


def _grupo_de(grupos: list[_Grupo], nombre: str) -> _Grupo:
    palabras = _palabras(nombre)
    candidatos = [g for g in grupos if _misma_persona(palabras, g.palabras)]
    if len(candidatos) == 1:
        candidatos[0].absorber(nombre)
        return candidatos[0]
    # Ninguna coincidencia, o varias (nombre ambiguo): persona aparte.
    grupo = _Grupo(nombre)
    grupos.append(grupo)
    return grupo


def avance_por_integrante(evidencias: list[dict], registrados: list[str] | None = None,
                          hoy: date | None = None) -> dict:
    """Agrupa la evidencia por persona y calcula su avance y participación.

    `evidencias`: dicts con fuente ('notion' | 'github' | 'drive'), id_externo,
    autor, fecha, descripcion, estado, fecha_limite y tipo_archivo.
    `registrados`: nombres de los integrantes registrados en el proyecto.
    """
    hoy = hoy or date.today()
    grupos: list[_Grupo] = []
    for nombre in registrados or []:
        if nombre.strip():
            _grupo_de(grupos, nombre.strip()).registrado = True

    sin_responsable = 0
    totales = {"tareas": 0, "commits": 0, "documentos": 0}
    for e in evidencias:
        fuente = e.get("fuente")
        if fuente == "notion":
            totales["tareas"] += 1
            limite = e.get("fecha_limite")
            limite_txt = _iso(limite)
            vencida = bool(limite_txt) and e.get("estado") != "Listo" and limite_txt[:10] < hoy.isoformat()
            item = {"id": e.get("id_externo"), "tarea": e.get("descripcion"), "estado": e.get("estado"),
                    "fecha_limite": limite_txt, "editada": _iso(e.get("fecha")), "vencida": vencida}
            nombres = _nombres(e.get("autor"))
            if not nombres:
                sin_responsable += 1
            for nombre in nombres:
                grupo = _grupo_de(grupos, nombre)
                grupo.fuentes.add("notion")
                grupo.tareas.append(item)
        elif fuente == "github":
            totales["commits"] += 1
            for nombre in _nombres(e.get("autor")):
                grupo = _grupo_de(grupos, nombre)
                grupo.fuentes.add("github")
                grupo.commits.append({"sha": e.get("id_externo"), "mensaje": e.get("descripcion"),
                                      "fecha": _iso(e.get("fecha"))})
        elif fuente == "drive":
            totales["documentos"] += 1
            for nombre in _nombres(e.get("autor")):
                grupo = _grupo_de(grupos, nombre)
                grupo.fuentes.add("drive")
                grupo.documentos.append({"id": e.get("id_externo"), "nombre": e.get("descripcion"),
                                         "fecha": _iso(e.get("fecha")), "tipo": e.get("tipo_archivo")})

    total_evidencia = sum(len(g.tareas) + len(g.commits) + len(g.documentos) for g in grupos)
    integrantes = []
    for g in grupos:
        listas = sum(1 for t in g.tareas if t["estado"] == "Listo")
        en_curso = sum(1 for t in g.tareas if t["estado"] == "En curso")
        propios = len(g.tareas) + len(g.commits) + len(g.documentos)
        integrantes.append({
            "nombre": g.nombre,
            "alias": sorted(g.alias - {g.nombre}),
            "fuentes": sorted(g.fuentes),
            "registrado": g.registrado,
            "tareas": {
                "asignadas": len(g.tareas),
                "listas": listas,
                "en_curso": en_curso,
                "sin_empezar": sum(1 for t in g.tareas if t["estado"] == "Sin empezar"),
                "sin_estado": sum(1 for t in g.tareas if not t["estado"]),
                "vencidas": sum(1 for t in g.tareas if t["vencida"]),
            },
            "avance_tareas_pct": _pct(listas, len(g.tareas)),
            "commits": len(g.commits),
            "documentos": len(g.documentos),
            "participacion_pct": _pct(propios, total_evidencia),
            "resumen": {
                "tareas": sorted(g.tareas, key=lambda t: (t["fecha_limite"] or "9999", t["tarea"] or "")),
                "commits": sorted(g.commits, key=lambda c: c["fecha"] or "", reverse=True),
                "documentos": sorted(g.documentos, key=lambda d: d["fecha"] or "", reverse=True),
            },
        })
    integrantes.sort(key=lambda i: (-(i["participacion_pct"] or 0), i["nombre"].lower()))
    return {
        "totales": {**totales, "tareas_sin_responsable": sin_responsable},
        "integrantes": integrantes,
    }
