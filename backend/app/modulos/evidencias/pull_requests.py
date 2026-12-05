# -*- coding: utf-8 -*-
"""Verificación de pull requests: lo que dice cada PR frente al código que trae.

Para cada PR se cruza lo que declara (título y descripción, con los códigos de
tarea como «TA-022») con lo que realmente contiene: quién escribió sus commits y
qué archivos cambia. Y para cada tarea en «Listo» de Notion se dice en qué PR
está y de quién es.

Es determinista: no interpreta el texto con IA. Solo se comparan códigos de
tarea, autores de los commits y tipos de archivo (código o documentación).
"""
from __future__ import annotations

import re

from app.modulos.evidencias.integrantes import (
    _misma_persona,
    _nombres,
    _palabras,
    _separar,
    codigo_de_tarea,
    codigos_en,
)
from app.modulos.supervision.coherencia import _NO_CODIGO, revisar_commit

_CODIGO_VISIBLE = re.compile(r"\s*([A-Za-z][\w]*(?:-[A-Za-z][\w]*)*-\d{1,4})\b")
RESULTADOS_PR = ("respaldado", "codigo_de_otro", "solo_documentacion", "sin_cambios", "sin_tarea")
RESULTADOS_TAREA = ("con_pr_propio", "en_pr_de_otro", "sin_pr")
MAX_ARCHIVOS = 6


def _lista(nombres: list[str]) -> str:
    nombres = list(dict.fromkeys(nombres))
    if not nombres:
        return ""
    return nombres[0] if len(nombres) == 1 else ", ".join(nombres[:-1]) + " y " + nombres[-1]


def _plural(n: int, uno: str, varios: str) -> str:
    return f"{n} {uno if n == 1 else varios}"


class _Personas:
    """Traduce usuarios de GitHub y personas de Notion al nombre del integrante registrado."""

    def __init__(self, registrados: list[dict] | None):
        self.por_github: dict[str, str] = {}
        self.integrantes: list[tuple[str, frozenset, frozenset]] = []
        for r in registrados or []:
            nombre = (r.get("nombre") or "").strip()
            if not nombre:
                continue
            for usuario in _separar(r.get("usuarios_github")):
                self.por_github[usuario.lstrip("@").casefold()] = nombre
            notion = (r.get("nombre_notion") or "").strip()
            self.integrantes.append((nombre, _palabras(nombre), _palabras(notion) if notion else frozenset()))

    def de_github(self, usuario: str | None) -> str:
        usuario = (usuario or "").strip()
        nombre = self.por_github.get(usuario.lstrip("@").casefold())
        if nombre:
            return nombre
        # El autor de un commit puede venir con su nombre en vez del usuario.
        palabras = _palabras(usuario)
        for nombre, propias, _ in self.integrantes:
            if palabras and _misma_persona(palabras, propias):
                return nombre
        return f"{usuario or 'desconocido'} (usuario de GitHub sin vincular)"

    def de_notion(self, persona: str) -> str:
        palabras = _palabras(persona)
        for nombre, propias, notion in self.integrantes:
            if notion and palabras == notion:
                return nombre
        for nombre, propias, notion in self.integrantes:
            if palabras and (_misma_persona(palabras, notion or propias)):
                return nombre
        return persona


def _tareas_de_notion(evidencias: list[dict], personas: _Personas) -> dict[str, dict]:
    tareas: dict[str, dict] = {}
    for e in evidencias:
        if e.get("fuente") != "notion":
            continue
        codigo = codigo_de_tarea(e.get("descripcion"))
        if not codigo:
            continue
        tareas[codigo] = {
            "codigo": codigo,
            # Como lo escribe el equipo en Notion («TA-022»), para mostrarlo tal cual.
            "visible": _CODIGO_VISIBLE.match(e.get("descripcion") or "").group(1)
            if _CODIGO_VISIBLE.match(e.get("descripcion") or "") else codigo,
            "tarea": e.get("descripcion"),
            "estado": e.get("estado"),
            "responsables": [personas.de_notion(n) for n in _nombres(e.get("autor"))],
        }
    return tareas


def _revisar_pr(pr: dict, tareas: dict[str, dict], personas: _Personas) -> dict:
    autor = personas.de_github(pr.get("autor"))
    texto = f"{pr.get('titulo') or ''}\n{pr.get('descripcion') or ''}"
    codigos = sorted(codigos_en(texto))
    conocidos = [c for c in codigos if c in tareas]
    # «CIERRE-TA-22» también produce «TA-22»: se informan solo los que existen en Notion,
    # salvo que ninguno exista (entonces se avisa con el primero mencionado).
    mencionados = [tareas[c]["visible"] for c in conocidos] or codigos[:1]

    commits = [c for c in pr.get("commits") or [] if not c.get("es_merge")]
    archivos = pr.get("archivos") or []
    nombres_archivos = [a["nombre"] for a in archivos]
    de_codigo = [n for n in nombres_archivos if not _NO_CODIGO.search(n)]
    cambios = sum((a.get("adiciones") or 0) + (a.get("eliminaciones") or 0) for a in archivos)

    login_autor = (pr.get("autor") or "").casefold()
    propios = [c for c in commits if (c.get("autor") or "").casefold() == login_autor
               or personas.de_github(c.get("autor")) == autor]
    ajenos = [c for c in commits if c not in propios]
    autores_ajenos = [personas.de_github(c.get("autor")) for c in ajenos]
    lista_tareas = _lista(mencionados)

    if not codigos:
        resultado = "sin_tarea"
        mensaje = "El PR no menciona ninguna tarea (por ejemplo, TA-022) en el título ni en la descripción."
    elif not archivos or cambios == 0:
        resultado = "sin_cambios"
        mensaje = f"Dice trabajar {lista_tareas}, pero no trae cambios en ningún archivo."
    elif not de_codigo:
        resultado = "solo_documentacion"
        mensaje = (f"Dice trabajar {lista_tareas}, pero solo cambia documentación o imágenes. "
                   "Si la tarea es teórica (un spike), es lo esperado.")
    elif commits and not propios:
        resultado = "codigo_de_otro"
        mensaje = (f"El PR lo abrió {autor}, pero el código es de {_lista(autores_ajenos)} "
                   f"({_plural(len(ajenos), 'commit', 'commits')}).")
    else:
        resultado = "respaldado"
        mensaje = (f"Trae {_plural(len(propios), 'commit', 'commits')} de {autor} y cambia "
                   f"{_plural(len(de_codigo), 'archivo de código', 'archivos de código')} para {lista_tareas}.")

    observaciones = []
    # Tareas de otro responsable, agrupadas por responsable: una línea por persona.
    ajenas: dict[str, list[str]] = {}
    for codigo in conocidos:
        responsables = tareas[codigo]["responsables"]
        if responsables and autor not in responsables:
            ajenas.setdefault(_lista(responsables), []).append(tareas[codigo]["visible"])
    for responsables, codigos_ajenos in ajenas.items():
        verbo = "está asignada" if len(codigos_ajenos) == 1 else "están asignadas"
        observaciones.append(f"{_lista(codigos_ajenos)} {verbo} en Notion a {responsables}, no a {autor}.")
    for codigo in codigos:
        if codigo not in tareas and not conocidos:
            observaciones.append(f"{codigo} no aparece entre las tareas de Notion con código.")
            break
    if resultado == "respaldado" and ajenos:
        observaciones.append(f"También trae commits de {_lista(autores_ajenos)}.")
    if archivos:
        motivo = revisar_commit(pr.get("titulo") or "", nombres_archivos,
                                sum(a.get("adiciones") or 0 for a in archivos),
                                sum(a.get("eliminaciones") or 0 for a in archivos))
        if motivo and resultado not in ("sin_cambios", "solo_documentacion"):
            observaciones.append(motivo.replace("El mensaje", "El título del PR", 1))

    return {
        "numero": pr.get("numero"),
        "titulo": pr.get("titulo"),
        "url": pr.get("url"),
        "estado": pr.get("estado"),
        "fecha": pr.get("fecha"),
        "autor": autor,
        "usuario": pr.get("autor"),
        "tareas": conocidos,
        "tareas_visibles": mencionados if conocidos else [],
        "resultado": resultado,
        "mensaje": mensaje,
        "observaciones": observaciones,
        "commits": len(commits),
        "commits_propios": len(propios),
        "autores_commits": _lista([autor] * bool(propios) + autores_ajenos),
        "archivos_codigo": len(de_codigo),
        "archivos": nombres_archivos[:MAX_ARCHIVOS],
        "archivos_total": len(nombres_archivos),
    }


def _revisar_tareas(revisados: list[dict], tareas: dict[str, dict]) -> list[dict]:
    salida = []
    for codigo, t in tareas.items():
        if t.get("estado") != "Listo":
            continue
        prs = [p for p in revisados if codigo in p["tareas"]]
        responsables = t["responsables"]
        propios = [p for p in prs if p["autor"] in responsables and p["resultado"] in ("respaldado", "solo_documentacion")]
        if propios:
            resultado = "con_pr_propio"
            numeros = _lista(["el PR #%s" % p["numero"] for p in propios])
            mensaje = f"Está en {numeros} de {_lista([p['autor'] for p in propios])}."
        elif prs:
            resultado = "en_pr_de_otro"
            quien = _lista(["el PR #%s de %s" % (p["numero"], p["autor"]) for p in prs])
            asignada = f", no en uno de {_lista(responsables)}" if responsables else ""
            mensaje = f"El código está en {quien}{asignada}."
        else:
            resultado = "sin_pr"
            mensaje = ("Ningún PR la menciona. Puede haberse subido con commits directos: "
                       "revísalo en la vista Verificación.")
        salida.append({
            "codigo": t["visible"],
            "tarea": t["tarea"],
            "responsables": responsables,
            "resultado": resultado,
            "mensaje": mensaje,
            "prs": [{"numero": p["numero"], "autor": p["autor"], "url": p["url"]} for p in prs],
        })
    orden = {r: i for i, r in enumerate(("en_pr_de_otro", "sin_pr", "con_pr_propio"))}
    salida.sort(key=lambda x: (orden[x["resultado"]], x["codigo"]))
    return salida


def verificar_pull_requests(prs: list[dict], evidencias: list[dict], registrados: list[dict] | None) -> dict:
    """Cruza los PR con las tareas de Notion y los integrantes registrados."""
    personas = _Personas(registrados)
    tareas = _tareas_de_notion(evidencias, personas)
    revisados = [_revisar_pr(pr, tareas, personas) for pr in prs]
    orden = {r: i for i, r in enumerate(("codigo_de_otro", "sin_cambios", "sin_tarea", "solo_documentacion", "respaldado"))}
    revisados_orden = sorted(revisados, key=lambda p: (orden[p["resultado"]], -(p["numero"] or 0)))
    por_tarea = _revisar_tareas(revisados, tareas)
    return {
        "resumen": {
            "prs": len(revisados),
            **{r: sum(p["resultado"] == r for p in revisados) for r in RESULTADOS_PR},
            "tareas_listas": len(por_tarea),
            **{r: sum(t["resultado"] == r for t in por_tarea) for r in RESULTADOS_TAREA},
        },
        "pull_requests": revisados_orden,
        "tareas": por_tarea,
    }
