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



# -- Pull requests: lo que dice cada PR frente al código que trae -------------------

MAX_PULL_REQUESTS = 30
_CACHE_PRS: dict[str, tuple[float, list[dict], bool]] = {}
_CACHE_SEGUNDOS = 600  # GitHub permite 5000 consultas por hora con token; cada PR cuesta 2


def leer_pull_requests(repo: str) -> tuple[list[dict], bool]:
    """PRs recientes del repositorio, leídos en vivo de GitHub (con caché de 10 minutos)."""
    import time

    from app.modulos.evidencias.adaptadores.github.cliente import GitHubClient, cargar_env

    guardado = _CACHE_PRS.get(repo)
    if guardado and time.monotonic() - guardado[0] < _CACHE_SEGUNDOS:
        return guardado[1], guardado[2]
    env = cargar_env()
    cliente = GitHubClient(token=env.get("GITHUB_TOKEN"), org=env.get("GITHUB_ORG"))
    prs = cliente.pull_requests_detallados(repo, maximo=MAX_PULL_REQUESTS)
    _CACHE_PRS[repo] = (time.monotonic(), prs, cliente.token_rechazado)
    return prs, cliente.token_rechazado


def obtener_lector_prs():
    return leer_pull_requests


@router.get("/pull-requests")
def verificar_pull_requests_proyecto(
    refrescar: bool = False,
    proyecto_id: int = Depends(proyecto_del_docente),
    sesion: Session = Depends(obtener_sesion),
    lector=Depends(obtener_lector_prs),
):
    """Cada PR frente a su código y cada tarea en «Listo» frente a los PR que la mencionan.

    Los PR se leen en vivo de GitHub; las tareas y los integrantes, de lo guardado.
    """
    from app.modulos.evidencias.adaptadores.github.cliente import GitHubError, RateLimitError
    from app.modulos.evidencias.pull_requests import verificar_pull_requests
    from app.modulos.evidencias.referencias import repositorio_github

    fuente, _ = servicio.consultar_fuente(sesion, proyecto_id, "github")
    repo = repositorio_github(fuente.referencia) if fuente else ""
    base = {"proyecto_id": proyecto_id, "repositorio": repo or None}
    if not repo or "/" not in repo or ":" in repo:
        return {**base, "estado": "no_disponible",
                "mensaje": "El proyecto no tiene un repositorio de GitHub con enlace (github.com/usuario/repositorio)."}
    if refrescar:
        _CACHE_PRS.pop(repo, None)
    try:
        prs, token_rechazado = lector(repo)
    except RateLimitError:
        return {**base, "estado": "fallo",
                "mensaje": "GitHub limitó las consultas por ahora. Revisa que el GITHUB_TOKEN del servidor esté vigente."}
    except GitHubError as error:
        texto = str(error)
        mensaje = ("GitHub no encontró el repositorio o el token no tiene acceso a él."
                   if any(c in texto for c in ("HTTP 404", "HTTP 401", "HTTP 403"))
                   else "No se pudo consultar GitHub en este momento. Inténtalo de nuevo.")
        return {**base, "estado": "fallo", "mensaje": mensaje}
    return {
        **base,
        "estado": "ok",
        "aviso": ("El token de GitHub del servidor fue rechazado; se leyó el repositorio como público."
                  if token_rechazado else None),
        **verificar_pull_requests(
            prs,
            servicio.evidencias_del_proyecto(sesion, proyecto_id),
            servicio.integrantes_registrados(sesion, proyecto_id),
        ),
    }
