# -*- coding: utf-8 -*-
"""TA-038 · Consultas de evidencias por proyecto y fuente."""
from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.compartido.modelos_orm import Evidencia, Fuente, Proyecto


def consultar_fuente(sesion: Session, proyecto_id: int, tipo: str, limite: int | None = None):
    """Devuelve (fuente, evidencias) o None si el proyecto no existe."""
    if sesion.get(Proyecto, proyecto_id) is None:
        return None
    fuente = sesion.scalar(
        select(Fuente).where(Fuente.proyecto_id == proyecto_id, Fuente.tipo == tipo)
    )
    consulta = (
        select(Evidencia)
        .join(Fuente, Fuente.id == Evidencia.fuente_id)
        .where(Evidencia.proyecto_id == proyecto_id, Fuente.tipo == tipo)
        .order_by(Evidencia.fecha.desc())
    )
    if limite:
        consulta = consulta.limit(limite)
    return fuente, list(sesion.scalars(consulta))

def evidencias_del_proyecto(sesion: Session, proyecto_id: int) -> list[dict]:
    """Toda la evidencia guardada del proyecto (GitHub, Notion y Drive) como dicts."""
    filas = sesion.execute(
        select(Evidencia, Fuente.tipo)
        .join(Fuente, Fuente.id == Evidencia.fuente_id)
        .where(Evidencia.proyecto_id == proyecto_id)
    ).all()
    return [
        {"fuente": tipo, "id_externo": e.id_externo, "autor": e.autor, "fecha": e.fecha,
         "descripcion": e.descripcion, "estado": e.estado, "fecha_limite": e.fecha_limite,
         "tipo_archivo": e.tipo_archivo, "detalle": e.detalle}
        for e, tipo in filas
    ]


def integrantes_registrados(sesion: Session, proyecto_id: int) -> list[dict]:
    """[{"nombre", "usuarios_github"}] de los integrantes registrados en el proyecto."""
    from app.compartido.modelos_orm import Integrante

    filas = sesion.execute(
        select(Integrante.nombre, Integrante.usuarios_github, Integrante.nombre_notion,
               Integrante.usuarios_drive)
        .where(Integrante.proyecto_id == proyecto_id).order_by(Integrante.id)
    ).all()
    return [{"nombre": n, "usuarios_github": g, "nombre_notion": no, "usuarios_drive": d}
            for n, g, no, d in filas]

