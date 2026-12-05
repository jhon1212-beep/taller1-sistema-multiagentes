# -*- coding: utf-8 -*-
"""HU-002 · Dominio del módulo proyectos.

Entidades puras: sin SQLAlchemy, FastAPI ni clientes HTTP.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date

TIPOS_FUENTE = ("github", "notion", "drive")
# GitHub y Notion son obligatorias; Drive es opcional (hay equipos que no usan
# una carpeta compartida). Un proyecto sin Drive simplemente no la registra.
FUENTES_OBLIGATORIAS = ("github", "notion")
FUENTES_OPCIONALES = ("drive",)


class ProyectoInvalido(ValueError):
    """Los datos del proyecto no cumplen las reglas de HU-002."""


class ProyectoNoEncontrado(LookupError):
    """No existe un proyecto con ese id para ese docente."""


@dataclass
class Integrante:
    nombre: str
    correo: str | None = None
    # Usuarios de GitHub (o nombres de autor de git) separados por coma.
    usuarios_github: str | None = None
    # Nombre exacto de su persona en Notion y sus usuarios de Drive (separados por coma).
    nombre_notion: str | None = None
    usuarios_drive: str | None = None


@dataclass
class Proyecto:
    docente_id: int
    nombre: str
    curso: str
    fecha_inicio: date
    fecha_fin: date
    url_publica: str
    elemento_verificar: str
    integrantes: list[Integrante]
    fuentes: dict[str, str]  # {"github": ..., "notion": ...[, "drive": ...]}
    activo: bool = True
    id: int | None = None
