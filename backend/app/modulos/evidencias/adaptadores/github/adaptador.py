# -*- coding: utf-8 -*-
"""TA-006 · Adaptador real de GitHub.

Implementa el puerto FuenteEvidencia (app/modulos/evidencias/puertos.py)
reutilizando el cliente de EN-001 (cliente.py, en esta misma carpeta). Es
el reemplazo de FuenteEvidenciaFalsa una vez conectado en main.py (TA-036).
"""
from __future__ import annotations

import logging

import os

from app.modulos.evidencias.adaptadores.github.cliente import GitHubClient, GitHubError, cargar_env
from app.modulos.evidencias.referencias import repositorio_github
from app.modulos.evidencias.dominio import Evidencia, EvidenciaGitHub

LIMITE_COMMITS = 20  # Criterio de aceptación de TA-006: hasta 20 commits
_POR_DEFECTO = object()
_log = logging.getLogger(__name__)


def _normalizar_commit(commit_crudo: dict, proyecto_id: int, detalle: dict | None = None) -> Evidencia:
    detalle = detalle or {}
    return EvidenciaGitHub(
        fuente="github",
        id_externo=commit_crudo["sha"],
        autor=commit_crudo.get("autor") or "desconocido",
        fecha=commit_crudo.get("fecha"),
        descripcion=commit_crudo.get("mensaje") or "",
        proyecto_id=proyecto_id,
        archivos=detalle.get("archivos"),
        adiciones=detalle.get("adiciones"),
        eliminaciones=detalle.get("eliminaciones"),
        es_merge=bool(detalle.get("es_merge")),
    )


def _con_detalle() -> bool:
    """R5 necesita una consulta más por commit; GITHUB_DETALLE_COMMITS=0 la apaga."""
    return os.getenv("GITHUB_DETALLE_COMMITS", "1").strip().lower() not in ("0", "false", "no")


class FuenteEvidenciaGitHub:
    """Implementación real del puerto FuenteEvidencia para GitHub.

    Puede lanzar GitHubError / RateLimitError (ver cliente.py); quien la
    use decide cómo manejarlo (ver agentes/agente_github.py).

    La pestaña GitHub y el Agente GitHub piden los últimos 20 commits. La
    supervisión pide todo el historial (sources.py): sin él no se puede verificar
    que una tarea dada por hecha en Notion tenga sus commits. El detalle de cada
    commit (archivos y líneas, para R5) cuesta una llamada más a la API, así que
    solo se pide para los `limite_detalle` más recientes; R5 solo mira los commits
    de los últimos días.
    """

    def __init__(self, limite_por_defecto: int | None = LIMITE_COMMITS,
                 limite_detalle: int | None = None):
        self.limite_por_defecto = limite_por_defecto
        self.limite_detalle = limite_detalle

    def obtener_evidencias(
        self,
        referencia: str,
        proyecto_id: int,
        *,
        limite: int | None = _POR_DEFECTO,  # type: ignore[assignment]
        desde: str | None = None,
    ) -> list[Evidencia]:
        if limite is _POR_DEFECTO:
            limite = self.limite_por_defecto
        env = cargar_env()
        cliente = GitHubClient(token=env.get("GITHUB_TOKEN"), org=env.get("GITHUB_ORG"))
        repo = repositorio_github(referencia)
        crudos = cliente.commits_detallados(repo, desde=desde, maximo=limite)
        if cliente.token_rechazado:
            _log.warning("GitHub rechazó GITHUB_TOKEN (401): se leyó %s sin token. Renueva el token.", repo)
        if not _con_detalle():
            return [_normalizar_commit(c, proyecto_id) for c in crudos]
        con_detalle = len(crudos) if self.limite_detalle is None else self.limite_detalle
        return [
            _normalizar_commit(c, proyecto_id, self._detalle(cliente, repo, c["sha"]) if i < con_detalle else None)
            for i, c in enumerate(crudos)
        ]

    @staticmethod
    def _detalle(cliente: GitHubClient, repo: str, sha: str) -> dict | None:
        # Sin detalle el commit sigue siendo evidencia; solo se omite R5 para él.
        try:
            return cliente.detalle_commit(repo, sha)
        except GitHubError:
            return None
