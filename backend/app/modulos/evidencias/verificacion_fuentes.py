# -*- coding: utf-8 -*-
"""Verificación de las fuentes del proyecto y vínculo de integrantes (HU-002).

Desde el formulario del proyecto el docente comprueba, antes de guardar, que el
sistema ve el repositorio de GitHub y la carpeta de Drive (la de Notion está en
notion_verificacion.py). Con lo que encuentra se propone el vínculo 1 a 1 de cada
persona de Notion con su usuario de GitHub y su usuario de Drive:

1. mismo correo (exacto, cuando las fuentes lo entregan);
2. nombre parecido (todas las palabras del nombre corto están en el largo);
3. si no hay una coincidencia única, queda sin vincular y el docente elige.

Cada usuario se propone para una sola persona. Los correos solo se usan aquí:
nunca se devuelven al navegador ni se guardan.
"""
from __future__ import annotations

import os

from app.modulos.evidencias.adaptadores.github.cliente import (
    GitHubClient,
    GitHubError,
    RateLimitError,
    cargar_env,
)
from app.modulos.evidencias.integrantes import _misma_persona, _palabras
from app.modulos.evidencias.referencias import carpeta_drive, repositorio_github

MAX_DOCUMENTOS = 500


def _correo_de_servicio() -> str | None:
    """Correo de la cuenta de servicio de Drive, para decir con quién compartir la carpeta."""
    import json

    valor = (os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON") or "").strip()
    try:
        if valor.startswith("{"):
            return json.loads(valor).get("client_email")
    except ValueError:
        return None
    return None


# -- GitHub -----------------------------------------------------------------------

def leer_github(enlace: str) -> dict:
    """Repositorio y autores (con correos, uso interno). Lanza GitHubError."""
    env = cargar_env()
    cliente = GitHubClient(token=env.get("GITHUB_TOKEN"), org=env.get("GITHUB_ORG"))
    repo = repositorio_github(enlace)
    if "/" not in repo or "://" in repo or repo.lower().startswith(("github.com", "www.")):
        raise ValueError("El enlace no es de un repositorio (github.com/usuario/repositorio).")
    datos = {**cliente.repositorio(repo), "autores": cliente.autores(repo)}
    return {**datos, "token_rechazado": cliente.token_rechazado}


def verificar_github(enlace: str) -> dict:
    try:
        datos = leer_github(enlace)
    except ValueError as error:
        return {"ok": False, "motivo": "enlace", "mensaje": str(error)}
    except RateLimitError:
        return {"ok": False, "motivo": "limite",
                "mensaje": "GitHub limitó las consultas por ahora. Inténtalo en unos minutos."}
    except GitHubError as error:
        if "HTTP 404" in str(error) or "HTTP 401" in str(error) or "HTTP 403" in str(error):
            return {"ok": False, "motivo": "sin_acceso",
                    "mensaje": "GitHub no encontró el repositorio. Revisa que el enlace sea el de la página "
                               "del repositorio (github.com/usuario/repositorio). Si es privado, el token de "
                               "GitHub del servidor debe tener permiso de lectura sobre él."}
        return {"ok": False, "motivo": "error", "mensaje": f"No se pudo consultar GitHub: {error}"}
    aviso = ("El token de GitHub del servidor fue rechazado (vencido o mal copiado); se leyó el "
             "repositorio como público. Renueva GITHUB_TOKEN para los repositorios privados."
             if datos.get("token_rechazado") else None)
    return {
        "ok": True, "aviso": aviso,
        "repositorio": datos["nombre"], "privado": datos["privado"], "rama": datos["rama"],
        "commits": sum(a["commits"] for a in datos["autores"]),
        "autores": [{"usuario": a["usuario"], "nombre": a["nombre"], "commits": a["commits"]}
                    for a in datos["autores"]],
    }


# -- Drive ------------------------------------------------------------------------

def leer_drive(enlace: str) -> list[dict]:
    """Editores de la carpeta (con correos, uso interno). Lanza DriveError."""
    from app.modulos.evidencias.adaptadores.drive.cliente import DriveClient

    archivos = DriveClient(os.environ.get("GOOGLE_SERVICE_ACCOUNT_JSON")).archivos_de_carpeta(
        carpeta_drive(enlace), maximo=MAX_DOCUMENTOS)
    por_nombre: dict[str, dict] = {}
    for archivo in archivos:
        nombre = archivo.get("editor")
        if not nombre:
            continue
        editor = por_nombre.setdefault(nombre, {"nombre": nombre, "correos": set(), "documentos": 0})
        editor["documentos"] += 1
        if archivo.get("correo_editor"):
            editor["correos"].add(archivo["correo_editor"])
    return [{"documentos_total": len(archivos)},
            *sorted(por_nombre.values(), key=lambda e: (-e["documentos"], e["nombre"].lower()))]


def verificar_drive(enlace: str) -> dict:
    from app.modulos.evidencias.adaptadores.drive.cliente import DriveError

    try:
        total, *editores = leer_drive(enlace)
    except DriveError as error:
        texto = str(error)
        if "GOOGLE_SERVICE_ACCOUNT_JSON" in texto or "Credenciales" in texto:
            return {"ok": False, "motivo": "sin_credenciales",
                    "mensaje": "El servidor no tiene configurada la cuenta de Google Drive."}
        if "HTTP 404" in texto or "HTTP 403" in texto:
            correo = _correo_de_servicio()
            con_quien = f" con {correo}" if correo else " con la cuenta de servicio del sistema"
            return {"ok": False, "motivo": "sin_acceso",
                    "mensaje": f"La carpeta no existe o no está compartida con el sistema. "
                               f"Compártela como lector{con_quien}."}
        return {"ok": False, "motivo": "error", "mensaje": f"No se pudo consultar Drive: {texto}"}
    return {"ok": True, "documentos": total["documentos_total"],
            "editores": [{"nombre": e["nombre"], "documentos": e["documentos"]} for e in editores]}


# -- Vínculo de integrantes ---------------------------------------------------------

def _parecido(persona: str, *nombres: str | None) -> bool:
    palabras = _palabras(persona)
    return any(n and _misma_persona(palabras, _palabras(n)) for n in nombres)


def _asignar(personas: list[dict], candidatos: list[dict], nombres_de, clave: str) -> dict[str, tuple[str, str]]:
    """Propone, para cada persona, un candidato distinto: primero por correo y luego por nombre.

    Devuelve {persona: (candidato, motivo)}. Un candidato que calza con varias
    personas (o una persona con varios candidatos) por nombre queda sin proponer.
    """
    usados: set[str] = set()
    propuesta: dict[str, tuple[str, str]] = {}
    for persona in personas:
        correo = (persona.get("correo") or "").lower()
        if not correo:
            continue
        for c in candidatos:
            if c[clave] not in usados and correo in c.get("correos", set()):
                propuesta[persona["nombre"]] = (c[clave], "correo")
                usados.add(c[clave])
                break
    libres = [c for c in candidatos if c[clave] not in usados]
    pendientes = [p for p in personas if p["nombre"] not in propuesta]
    for persona in pendientes:
        coinciden = [c for c in libres if _parecido(persona["nombre"], *nombres_de(c))]
        if len(coinciden) != 1:
            continue
        candidato = coinciden[0]
        rivales = [p for p in pendientes if _parecido(p["nombre"], *nombres_de(candidato))]
        if len(rivales) == 1:
            propuesta[persona["nombre"]] = (candidato[clave], "nombre")
            libres.remove(candidato)
    return propuesta


def sugerir_vinculos(personas: list[dict], autores: list[dict], editores: list[dict]) -> dict:
    """Una fila por persona de Notion con su usuario de GitHub y de Drive propuestos."""
    github = _asignar(personas, autores, lambda a: (a["usuario"], a.get("nombre")), "usuario")
    drive = _asignar(personas, editores, lambda e: (e["nombre"],), "nombre")
    filas = []
    for persona in personas:
        g, d = github.get(persona["nombre"]), drive.get(persona["nombre"])
        filas.append({
            "nombre_notion": persona["nombre"], "tareas": persona.get("tareas", 0),
            "github": g[0] if g else None, "motivo_github": g[1] if g else None,
            "drive": d[0] if d else None, "motivo_drive": d[1] if d else None,
        })
    usados_g = {f["github"] for f in filas if f["github"]}
    usados_d = {f["drive"] for f in filas if f["drive"]}
    return {
        "filas": filas,
        "github_libres": [{"usuario": a["usuario"], "nombre": a.get("nombre"), "commits": a["commits"]}
                          for a in autores if a["usuario"] not in usados_g],
        "drive_libres": [{"nombre": e["nombre"], "documentos": e["documentos"]}
                         for e in editores if e["nombre"] not in usados_d],
    }


def vincular_integrantes(notion: str, github: str, drive: str | None = None) -> dict:
    """Lee las fuentes y propone el vínculo. Si una fuente falla, lo dice y sigue con las demás."""
    from app.modulos.evidencias.adaptadores.notion.adaptador import con_cada_token
    from app.modulos.evidencias.notion_verificacion import MAX_TAREAS_VERIFICACION, personas_de
    from app.modulos.evidencias.referencias import base_notion

    errores: dict[str, str] = {}
    personas: list[dict] = []
    try:
        referencia = base_notion(notion)
        tareas = con_cada_token(referencia, lambda c: c.tareas(referencia, maximo=MAX_TAREAS_VERIFICACION))
        personas = personas_de(tareas)
    except Exception:  # noqa: BLE001 - el detalle lo da «Verificar acceso» de Notion
        errores["notion"] = "No se pudo leer Notion: usa «Verificar acceso» para ver el motivo."
    autores: list[dict] = []
    try:
        autores = leer_github(github)["autores"]
    except Exception:  # noqa: BLE001
        errores["github"] = "No se pudo leer GitHub: usa «Verificar acceso» para ver el motivo."
    editores: list[dict] = []
    if drive:
        try:
            editores = leer_drive(drive)[1:]
        except Exception:  # noqa: BLE001
            errores["drive"] = "No se pudo leer Drive: usa «Verificar acceso» para ver el motivo."
    return {**sugerir_vinculos(personas, autores, editores), "errores": errores}
