# -*- coding: utf-8 -*-
"""TA-038 · Rutas que usan las pestañas GitHub, Notion y Drive del Detalle.

Exigen el token de sesión y responden 404 si el proyecto no es del docente.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.compartido.db import obtener_sesion
from app.modulos.autenticacion.rutas import docente_actual
from app.modulos.evidencias import servicio
from app.modulos.proyectos.dominio import ProyectoNoEncontrado
from app.modulos.proyectos.rutas import obtener_servicio
from app.modulos.proyectos.servicio import ServicioProyectos

router = APIRouter(prefix="/proyectos/{proyecto_id}", tags=["evidencias"])

LIMITE_COMMITS = 20


def proyecto_del_docente(
    proyecto_id: int,
    docente_id: int = Depends(docente_actual),
    proyectos: ServicioProyectos = Depends(obtener_servicio),
) -> int:
    """Id del proyecto si pertenece al docente de la sesión; si no, 404."""
    try:
        return proyectos.obtener(docente_id, proyecto_id).id
    except ProyectoNoEncontrado as error:
        raise HTTPException(status_code=404, detail=str(error))


def _responder(proyecto_id, tipo, convertir, sesion, limite=None):
    resultado = servicio.consultar_fuente(sesion, proyecto_id, tipo, limite)
    if resultado is None:
        raise HTTPException(status_code=404, detail="Proyecto no encontrado")
    fuente, evidencias = resultado
    if fuente is None:
        estado = "no_configurada"  # el proyecto no registró esta fuente (Drive es opcional)
    else:
        estado = "ok" if fuente.estado == "ok" else "fallo"
    return {
        "proyecto_id": proyecto_id,
        "fuente": tipo,
        "estado_fuente": estado,
        "ultima_extraccion": fuente.ultima_sincronizacion if fuente else None,
        "total": len(evidencias),
        "items": [convertir(e) for e in evidencias],
    }


@router.get("/commits")
def listar_commits(proyecto_id: int = Depends(proyecto_del_docente), sesion: Session = Depends(obtener_sesion)):
    return _responder(
        proyecto_id, "github",
        lambda e: {"sha": e.id_externo, "autor": e.autor, "fecha": e.fecha, "mensaje": e.descripcion},
        sesion, LIMITE_COMMITS,
    )


@router.get("/tareas")
def listar_tareas(proyecto_id: int = Depends(proyecto_del_docente), sesion: Session = Depends(obtener_sesion)):
    return _responder(
        proyecto_id, "notion",
        lambda e: {"tarea": e.descripcion, "responsable": e.autor, "estado": e.estado, "fecha_limite": e.fecha_limite},
        sesion,
    )


@router.get("/documentos")
def listar_documentos(proyecto_id: int = Depends(proyecto_del_docente), sesion: Session = Depends(obtener_sesion)):
    return _responder(
        proyecto_id, "drive",
        # "id" permite al frontend armar el enlace para abrir el archivo en Drive.
        lambda e: {"id": e.id_externo, "nombre": e.descripcion, "ultimo_editor": e.autor,
                   "fecha": e.fecha, "tipo": e.tipo_archivo},
        sesion,
    )


@router.get("/integrantes")
def avance_integrantes(proyecto_id: int = Depends(proyecto_del_docente), sesion: Session = Depends(obtener_sesion)):
    """Avance y participación por integrante, con el detalle de lo que hizo cada uno.

    Usa la evidencia guardada en la última supervisión (la misma de las pestañas
    GitHub, Notion y Drive) y los integrantes registrados en el proyecto.
    """
    from app.compartido.modelos_orm import Proyecto
    from app.modulos.evidencias.integrantes import avance_por_integrante

    inicio = sesion.get(Proyecto, proyecto_id).fecha_inicio
    return {
        "proyecto_id": proyecto_id,
        "inicio_proyecto": inicio.isoformat() if inicio else None,
        **avance_por_integrante(
            servicio.evidencias_del_proyecto(sesion, proyecto_id),
            servicio.integrantes_registrados(sesion, proyecto_id),
            inicio_proyecto=inicio,
        ),
    }

