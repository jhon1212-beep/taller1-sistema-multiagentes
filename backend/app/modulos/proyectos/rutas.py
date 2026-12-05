# -*- coding: utf-8 -*-
"""HU-002 · Rutas del módulo proyectos.

POST   /proyectos                   registrar            (CP-04, CP-05)
GET    /proyectos                   listar los del docente
GET    /proyectos/{id}              ver uno
PUT    /proyectos/{id}              editar
PATCH  /proyectos/{id}/desactivar   desactivar (no se borra)
PATCH  /proyectos/{id}/reactivar    volver a activar

Todas exigen el token de sesión: el docente sale del token (HU-001).
"""
from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.compartido.db import obtener_sesion
from app.modulos.autenticacion.rutas import docente_actual
from app.modulos.proyectos.adaptadores.sql import RepositorioProyectosSQL
from app.modulos.proyectos.dominio import (
    Integrante,
    Proyecto,
    ProyectoInvalido,
    ProyectoNoEncontrado,
)
from app.modulos.proyectos.servicio import ServicioProyectos

router = APIRouter(prefix="/proyectos", tags=["proyectos"])


# -- esquemas HTTP -----------------------------------------------------------
class IntegranteIn(BaseModel):
    nombre: str = Field(min_length=1, max_length=120)
    correo: str | None = Field(default=None, max_length=255)
    # Usuarios de GitHub del integrante, separados por coma (opcional).
    usuarios_github: str | None = Field(default=None, max_length=255)
    # Su persona en Notion y sus usuarios de Drive (opcionales; vínculo 1 a 1).
    nombre_notion: str | None = Field(default=None, max_length=120)
    usuarios_drive: str | None = Field(default=None, max_length=255)


class FuentesIn(BaseModel):
    github: str = Field(min_length=1, max_length=500)
    notion: str = Field(min_length=1, max_length=500)
    # Opcional: sin carpeta de Drive el Supervisor la marca "no_configurada".
    drive: str | None = Field(default=None, max_length=500)


class ProyectoIn(BaseModel):
    nombre: str = Field(min_length=1, max_length=150)
    curso: str = Field(min_length=1, max_length=100)
    fecha_inicio: date
    fecha_fin: date
    url_publica: str = Field(min_length=1, max_length=500)
    elemento_verificar: str = Field(min_length=1, max_length=255)
    integrantes: list[IntegranteIn] = Field(min_length=1)
    fuentes: FuentesIn


class ProyectoOut(ProyectoIn):
    id: int
    activo: bool


# -- dependencias ------------------------------------------------------------
# `docente_actual` viene de autenticacion: lee el token Bearer y responde 401 si
# falta o no es válido. Antes era una función temporal que devolvía siempre el
# docente 1, y así cualquiera podía listar o desactivar proyectos sin sesión.


def obtener_servicio(sesion: Session = Depends(obtener_sesion)) -> ServicioProyectos:
    return ServicioProyectos(RepositorioProyectosSQL(sesion))


# -- conversiones ------------------------------------------------------------
def _a_dominio(datos: ProyectoIn, docente_id: int) -> Proyecto:
    return Proyecto(
        docente_id=docente_id,
        nombre=datos.nombre,
        curso=datos.curso,
        fecha_inicio=datos.fecha_inicio,
        fecha_fin=datos.fecha_fin,
        url_publica=datos.url_publica,
        elemento_verificar=datos.elemento_verificar,
        integrantes=[Integrante(i.nombre, i.correo, i.usuarios_github, i.nombre_notion, i.usuarios_drive)
                     for i in datos.integrantes],
        fuentes={t: r for t, r in datos.fuentes.model_dump().items() if r},
    )


def _a_salida(p: Proyecto) -> ProyectoOut:
    return ProyectoOut(
        id=p.id,
        activo=p.activo,
        nombre=p.nombre,
        curso=p.curso,
        fecha_inicio=p.fecha_inicio,
        fecha_fin=p.fecha_fin,
        url_publica=p.url_publica,
        elemento_verificar=p.elemento_verificar,
        integrantes=[IntegranteIn(nombre=i.nombre, correo=i.correo, usuarios_github=i.usuarios_github,
                                  nombre_notion=i.nombre_notion, usuarios_drive=i.usuarios_drive)
                     for i in p.integrantes],
        fuentes=FuentesIn(**p.fuentes),
    )


# -- rutas -------------------------------------------------------------------
@router.post("", response_model=ProyectoOut, status_code=201)
def registrar(
    datos: ProyectoIn,
    docente_id: int = Depends(docente_actual),
    servicio: ServicioProyectos = Depends(obtener_servicio),
):
    try:
        return _a_salida(servicio.registrar(_a_dominio(datos, docente_id)))
    except ProyectoInvalido as error:
        raise HTTPException(status_code=422, detail=str(error))


@router.get("", response_model=list[ProyectoOut])
def listar(
    incluir_inactivos: bool = False,
    docente_id: int = Depends(docente_actual),
    servicio: ServicioProyectos = Depends(obtener_servicio),
):
    return [_a_salida(p) for p in servicio.listar(docente_id, incluir_inactivos)]


@router.get("/{proyecto_id}", response_model=ProyectoOut)
def ver(
    proyecto_id: int,
    docente_id: int = Depends(docente_actual),
    servicio: ServicioProyectos = Depends(obtener_servicio),
):
    try:
        return _a_salida(servicio.obtener(docente_id, proyecto_id))
    except ProyectoNoEncontrado as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.put("/{proyecto_id}", response_model=ProyectoOut)
def editar(
    proyecto_id: int,
    datos: ProyectoIn,
    docente_id: int = Depends(docente_actual),
    servicio: ServicioProyectos = Depends(obtener_servicio),
):
    try:
        return _a_salida(servicio.editar(docente_id, proyecto_id, _a_dominio(datos, docente_id)))
    except ProyectoNoEncontrado as error:
        raise HTTPException(status_code=404, detail=str(error))
    except ProyectoInvalido as error:
        raise HTTPException(status_code=422, detail=str(error))


@router.patch("/{proyecto_id}/desactivar", response_model=ProyectoOut)
def desactivar(
    proyecto_id: int,
    docente_id: int = Depends(docente_actual),
    servicio: ServicioProyectos = Depends(obtener_servicio),
):
    try:
        return _a_salida(servicio.desactivar(docente_id, proyecto_id))
    except ProyectoNoEncontrado as error:
        raise HTTPException(status_code=404, detail=str(error))


@router.patch("/{proyecto_id}/reactivar", response_model=ProyectoOut)
def reactivar(
    proyecto_id: int,
    docente_id: int = Depends(docente_actual),
    servicio: ServicioProyectos = Depends(obtener_servicio),
):
    try:
        return _a_salida(servicio.reactivar(docente_id, proyecto_id))
    except ProyectoNoEncontrado as error:
        raise HTTPException(status_code=404, detail=str(error))
