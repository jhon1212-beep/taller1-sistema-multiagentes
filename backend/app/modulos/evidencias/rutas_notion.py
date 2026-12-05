# -*- coding: utf-8 -*-
"""Ruta del formulario de proyecto para verificar el enlace de Notion (HU-002).

Exige la sesión del docente. No guarda nada: solo consulta Notion y describe la
base de tareas que leerán los agentes.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from app.modulos.autenticacion.rutas import docente_actual
from app.modulos.evidencias.notion_verificacion import verificar_enlace

router = APIRouter(prefix="/fuentes/notion", tags=["evidencias"])


class VerificarNotionIn(BaseModel):
    enlace: str = Field(min_length=1, max_length=500)


@router.post("/verificar")
def verificar_notion(cuerpo: VerificarNotionIn, _docente_id: int = Depends(docente_actual)) -> dict:
    """Comprueba el enlace (de la base o de la página del grupo) con los tokens del servidor."""
    return verificar_enlace(cuerpo.enlace.strip())


# -- GitHub, Drive y vínculo de integrantes -----------------------------------------
router_fuentes = APIRouter(prefix="/fuentes", tags=["evidencias"])


class EnlaceIn(BaseModel):
    enlace: str = Field(min_length=1, max_length=500)


class VinculosIn(BaseModel):
    notion: str = Field(min_length=1, max_length=500)
    github: str = Field(min_length=1, max_length=500)
    drive: str | None = Field(default=None, max_length=500)


@router_fuentes.post("/github/verificar")
def verificar_github(cuerpo: EnlaceIn, _docente_id: int = Depends(docente_actual)) -> dict:
    """Comprueba que el sistema ve el repositorio y lista sus autores (sin correos)."""
    from app.modulos.evidencias.verificacion_fuentes import verificar_github as verificar

    return verificar(cuerpo.enlace.strip())


@router_fuentes.post("/drive/verificar")
def verificar_drive(cuerpo: EnlaceIn, _docente_id: int = Depends(docente_actual)) -> dict:
    """Comprueba que el sistema ve la carpeta y lista sus editores (sin correos)."""
    from app.modulos.evidencias.verificacion_fuentes import verificar_drive as verificar

    return verificar(cuerpo.enlace.strip())


@router_fuentes.post("/vinculos")
def sugerir_vinculos(cuerpo: VinculosIn, _docente_id: int = Depends(docente_actual)) -> dict:
    """Propone el vínculo 1 a 1 de cada persona de Notion con su usuario de GitHub y de Drive."""
    from app.modulos.evidencias.verificacion_fuentes import vincular_integrantes

    return vincular_integrantes(cuerpo.notion.strip(), cuerpo.github.strip(),
                                (cuerpo.drive or "").strip() or None)
