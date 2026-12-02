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
