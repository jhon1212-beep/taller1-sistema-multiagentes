# -*- coding: utf-8 -*-
"""Avance por integrante a partir de la evidencia guardada del proyecto.

Los integrantes salen de la propia evidencia (responsables de Notion, autores de
GitHub y editores de Drive) y de los integrantes registrados en el proyecto. Para
cada uno se calcula:

- avance de sus tareas: tareas en «Listo» / tareas que tiene asignadas en Notion;
- participación: cuánta de la evidencia del equipo (tareas + commits + documentos)
  es suya;
- el detalle de todo lo que hizo (para la opción «Resumen»).

Los nombres solo se unen cuando coinciden: «Luis Reyes» y «LUIS BENJAMIN REYES
GUERRERO» son la misma persona (todas las palabras del nombre corto están en el
largo). Un usuario de GitHub como «jhon1212-beep» no se parece a ningún nombre:
solo se une a un integrante si el docente lo registró como su usuario de GitHub
(campo «usuarios_github» del integrante). Si no, se muestra aparte y se avisa
que está sin vincular. No se adivina: es mejor mostrar dos filas que atribuirle a
alguien el trabajo de otro.

Verificación de lo declarado (verificar_tareas): para cada tarea en «Listo» se
buscan los commits y documentos que mencionan su código (por ejemplo «TA-022»)
y se compara su autor con el responsable de Notion.
"""
from __future__ import annotations

import re
import unicodedata
from datetime import date, datetime

SIN_RESPONSABLE = "Sin responsable"
_IGNORAR = {"", "desconocido", "sin responsable"}


def _palabras(nombre: str) -> frozenset[str]:
    sin_tildes = "".join(c for c in unicodedata.normalize("NFD", nombre or "")
                         if unicodedata.category(c) != "Mn")
    return frozenset(p for p in re.split(r"[^a-z0-9]+", sin_tildes.lower()) if p)


def _misma_persona(a: frozenset[str], b: frozenset[str]) -> bool:
    """Mismas palabras, o todas las del nombre corto dentro del largo.

    Un nombre de una sola palabra (por ejemplo, el apellido «Castro») solo se une
    si tiene al menos 4 letras; además, quien llama exige que coincida con una
    sola persona.
    """
    if a == b:
        return True
    corto, largo = (a, b) if len(a) <= len(b) else (b, a)
    if not corto or not corto <= largo:
        return False
    return len(corto) >= 2 or len(next(iter(corto))) >= 4


def _nombres(autor: str | None) -> list[str]:
    """Una tarea de Notion puede tener varios responsables («Ana, Luis», «Reyes y Castro»)."""
    partes = re.split(r",|;|/|&|\s+y\s+", autor or "")
    return [n.strip() for n in partes if n.strip().lower() not in _IGNORAR]


def _autor(autor: str | None) -> list[str]:
    """Autor de un commit o documento: siempre una sola persona.

    git puede guardar el nombre como «Reyes Guerrero, Luis Benjamin»; partirlo por
    la coma contaría el mismo commit dos veces.
    """
    nombre = (autor or "").strip()
    return [] if nombre.lower() in _IGNORAR else [nombre]


def _iso(valor) -> str | None:
    if isinstance(valor, (datetime, date)):
        return valor.isoformat()
    return valor


def _pct(parte: int, total: int) -> float | None:
    return round(100 * parte / total, 1) if total else None


class _Grupo:
    def __init__(self, nombre: str):
        self.nombre = nombre
        self.palabras = _palabras(nombre)
        self.alias: set[str] = {nombre}
        self.fuentes: set[str] = set()
        self.registrado = False
        self.github: set[str] = set()  # usuarios de GitHub registrados por el docente
        self.autores_git: set[str] = set()  # nombres con que aparece en los commits
        self.tareas: list[dict] = []
        self.commits: list[dict] = []
        self.documentos: list[dict] = []

    def absorber(self, nombre: str) -> None:
        self.alias.add(nombre)
        palabras = _palabras(nombre)
        if len(palabras) > len(self.palabras):  # se muestra el nombre más completo
            self.nombre, self.palabras = nombre, palabras


def _grupo_de(grupos: list[_Grupo], nombre: str) -> _Grupo:
    palabras = _palabras(nombre)
    candidatos = [g for g in grupos if _misma_persona(palabras, g.palabras)]
    if len(candidatos) > 1:
        # Si una sola coincidencia es un integrante registrado (o tiene exactamente las
        # mismas palabras), es esa: un nombre suelto visto antes no debe volverlo ambiguo.
        exactos = [g for g in candidatos if g.palabras == palabras]
        registrados = [g for g in candidatos if g.registrado]
        candidatos = exactos if len(exactos) == 1 else registrados
    if len(candidatos) == 1:
        candidatos[0].absorber(nombre)
        return candidatos[0]
    # Ninguna coincidencia, o varias (nombre ambiguo): persona aparte.
    grupo = _Grupo(nombre)
    grupos.append(grupo)
    return grupo


def _clave_github(usuario: str) -> str:
    return (usuario or "").strip().lstrip("@").lower()


def _registrado(item) -> tuple[str, list[str]]:
    """«Ana» o {"nombre": "Ana", "usuarios_github": "ana-dev, ana"} -> (nombre, usuarios)."""
    if isinstance(item, dict):
        usuarios = [u.strip().lstrip("@") for u in (item.get("usuarios_github") or "").split(",")]
        return (item.get("nombre") or "").strip(), [u for u in usuarios if u]
    return (item or "").strip(), []


def avance_por_integrante(evidencias: list[dict], registrados: list | None = None,
                          hoy: date | None = None) -> dict:
    """Agrupa la evidencia por persona y calcula su avance y participación.

    `evidencias`: dicts con fuente ('notion' | 'github' | 'drive'), id_externo,
    autor, fecha, descripcion, estado, fecha_limite y tipo_archivo.
    `registrados`: integrantes registrados en el proyecto, como nombres o como
    dicts {"nombre", "usuarios_github"}.
    """
    hoy = hoy or date.today()
    grupos: list[_Grupo] = []
    por_github: dict[str, _Grupo] = {}
    for item in registrados or []:
        nombre, usuarios = _registrado(item)
        if not nombre:
            continue
        grupo = _grupo_de(grupos, nombre)
        grupo.registrado = True
        for usuario in usuarios:
            grupo.github.add(usuario)
            # Un usuario registrado en dos integrantes es ambiguo: no se une a ninguno.
            clave = _clave_github(usuario)
            por_github[clave] = None if clave in por_github and por_github[clave] is not grupo else grupo

    sin_responsable = 0
    sin_asignar: list[dict] = []
    totales = {"tareas": 0, "commits": 0, "documentos": 0}
    for e in evidencias:
        fuente = e.get("fuente")
        if fuente == "notion":
            totales["tareas"] += 1
            limite = e.get("fecha_limite")
            limite_txt = _iso(limite)
            vencida = bool(limite_txt) and e.get("estado") != "Listo" and limite_txt[:10] < hoy.isoformat()
            item = {"id": e.get("id_externo"), "tarea": e.get("descripcion"), "estado": e.get("estado"),
                    "fecha_limite": limite_txt, "editada": _iso(e.get("fecha")), "vencida": vencida}
            nombres = _nombres(e.get("autor"))
            if not nombres:
                sin_responsable += 1
                sin_asignar.append(item)
            item["responsables"] = []
            for nombre in nombres:
                grupo = _grupo_de(grupos, nombre)
                grupo.fuentes.add("notion")
                grupo.tareas.append(item)
                item["responsables"].append(grupo)
        elif fuente == "github":
            totales["commits"] += 1
            for nombre in _autor(e.get("autor")):
                grupo = por_github.get(_clave_github(nombre))
                if grupo is not None:
                    grupo.alias.add(nombre)
                else:
                    grupo = _grupo_de(grupos, nombre)
                grupo.autores_git.add(nombre)
                grupo.fuentes.add("github")
                grupo.commits.append({"sha": e.get("id_externo"), "mensaje": e.get("descripcion"),
                                      "fecha": _iso(e.get("fecha"))})
        elif fuente == "drive":
            totales["documentos"] += 1
            for nombre in _autor(e.get("autor")):
                grupo = _grupo_de(grupos, nombre)
                grupo.fuentes.add("drive")
                grupo.documentos.append({"id": e.get("id_externo"), "nombre": e.get("descripcion"),
                                         "fecha": _iso(e.get("fecha")), "tipo": e.get("tipo_archivo")})

    verificacion = verificar_tareas(grupos, sin_asignar)
    total_evidencia = sum(len(g.tareas) + len(g.commits) + len(g.documentos) for g in grupos)
    integrantes = []
    for g in grupos:
        listas = sum(1 for t in g.tareas if t["estado"] == "Listo")
        en_curso = sum(1 for t in g.tareas if t["estado"] == "En curso")
        propios = len(g.tareas) + len(g.commits) + len(g.documentos)
        integrantes.append({
            "nombre": g.nombre,
            "alias": sorted(g.alias - {g.nombre}),
            "fuentes": sorted(g.fuentes),
            "registrado": g.registrado,
            "usuarios_github": sorted(g.github, key=str.lower),
            "autores_github": sorted(g.autores_git, key=str.lower),
            "tareas": {
                "asignadas": len(g.tareas),
                "listas": listas,
                "en_curso": en_curso,
                "sin_empezar": sum(1 for t in g.tareas if t["estado"] == "Sin empezar"),
                "sin_estado": sum(1 for t in g.tareas if not t["estado"]),
                "vencidas": sum(1 for t in g.tareas if t["vencida"]),
            },
            "avance_tareas_pct": _pct(listas, len(g.tareas)),
            "commits": len(g.commits),
            "documentos": len(g.documentos),
            "participacion_pct": _pct(propios, total_evidencia),
            "verificacion": verificacion["por_grupo"].get(id(g), _resumen_vacio()),
            "resumen": {
                "tareas": sorted((_sin_grupos(t) for t in g.tareas),
                                 key=lambda t: (t["fecha_limite"] or "9999", t["tarea"] or "")),
                "commits": sorted(g.commits, key=lambda c: c["fecha"] or "", reverse=True),
                "documentos": sorted(g.documentos, key=lambda d: d["fecha"] or "", reverse=True),
            },
        })
    integrantes.sort(key=lambda i: (-(i["participacion_pct"] or 0), i["nombre"].lower()))
    sin_vincular = [
        {"usuario": g.nombre, "commits": len(g.commits)}
        for g in grupos if not g.registrado and g.commits and not g.tareas and not g.documentos
    ]
    return {
        "totales": {**totales, "tareas_sin_responsable": sin_responsable},
        "integrantes": integrantes,
        "github_sin_vincular": sorted(sin_vincular, key=lambda u: (-u["commits"], u["usuario"].lower())),
        "verificacion": {"resumen": verificacion["resumen"], "tareas": verificacion["tareas"]},
    }


# -- verificación de lo declarado en Notion -----------------------------------------
# Código de una tarea: letras, guion y número («TA-022», «HU-4»). Se compara sin los
# ceros a la izquierda, así «TA-22» y «TA-022» son el mismo.
_PREFIJO = r"([A-Za-z]{2,5}(?:-[A-Za-z]{2,5})*)"  # «TA», «EN-UI»
_CODIGO = re.compile(r"\b" + _PREFIJO + r"-0*(\d{1,4})\b")
_CODIGO_INICIAL = re.compile(r"^\W*" + _PREFIJO + r"-0*(\d{1,4})\b")
_MERGE = re.compile(r"^\s*Merge (pull request|branch|remote-tracking branch)\b", re.IGNORECASE)

RESULTADOS = ("respaldada", "subida_por_otro", "solo_integracion", "sin_evidencia",
              "sin_responsable", "sin_codigo")


def _clave(prefijo: str, numero: str) -> str:
    return f"{prefijo.upper()}-{int(numero)}"


def codigo_de_tarea(titulo: str | None) -> str | None:
    """«TA-022 Consolidación diaria» -> «TA-22» (None si el título no empieza con un código)."""
    m = _CODIGO_INICIAL.match(titulo or "")
    return _clave(*m.groups()) if m else None


def codigos_en(texto: str | None) -> set[str]:
    """Códigos mencionados en un texto. «cierre-TA-022» cuenta como «CIERRE-TA-22» y «TA-22»."""
    codigos = set()
    for prefijo, numero in _CODIGO.findall(texto or ""):
        partes = prefijo.split("-")
        codigos.update(_clave("-".join(partes[i:]), numero) for i in range(len(partes)))
    return codigos


def _resumen_vacio() -> dict:
    return {"listas": 0, **{r: 0 for r in RESULTADOS}, "subidas_para_otros": 0}


def _sin_grupos(tarea: dict) -> dict:
    return {k: v for k, v in tarea.items() if k != "responsables"}


def _nombre_visible(g: _Grupo) -> str:
    return g.nombre if g.registrado or g.tareas else f"{g.nombre} (usuario de GitHub sin vincular)"


def _lista(nombres: list[str]) -> str:
    return nombres[0] if len(nombres) == 1 else ", ".join(nombres[:-1]) + " y " + nombres[-1]


def verificar_tareas(grupos: list[_Grupo], sin_asignar: list[dict]) -> dict:
    """¿Lo que Notion da por hecho está en GitHub (o Drive), subido por su responsable?

    Para cada tarea en «Listo» con código se buscan los commits y documentos que lo
    mencionan y se clasifica la tarea:

    - respaldada: al menos un commit o documento de un responsable la menciona;
    - subida_por_otro: la mencionan solo commits o documentos de otros integrantes;
    - solo_integracion: solo la menciona un merge (la integración la hizo otra persona
      y no hay commits propios que la nombren);
    - sin_evidencia: ningún commit ni documento la menciona;
    - sin_responsable: tiene evidencia, pero la tarea no tiene responsable en Notion;
    - sin_codigo: el título no tiene código y no se puede buscar.

    Solo se lee la primera línea de cada commit (la que guarda la supervisión).
    """
    menciones: dict[str, list[tuple[_Grupo, str, dict]]] = {}
    for g in grupos:
        for c in g.commits:
            tipo = "merge" if _MERGE.match(c["mensaje"] or "") else "commit"
            for codigo in codigos_en(c["mensaje"]):
                menciones.setdefault(codigo, []).append((g, tipo, c))
        for d in g.documentos:
            for codigo in codigos_en(d["nombre"]):
                menciones.setdefault(codigo, []).append((g, "documento", d))

    tareas = {id(t): t for g in grupos for t in g.tareas}
    tareas.update({id(t): t for t in sin_asignar})
    por_grupo: dict[int, dict] = {}
    resumen = {"listas": 0, **{r: 0 for r in RESULTADOS}}
    salida = []
    for t in tareas.values():
        if t["estado"] != "Listo":
            continue
        responsables: list[_Grupo] = t.get("responsables", [])
        codigo = codigo_de_tarea(t["tarea"])
        encontradas = menciones.get(codigo, []) if codigo else []
        propias = [m for m in encontradas if m[1] != "merge"]
        autores: dict[int, dict] = {}
        for g, tipo, _ in encontradas:
            a = autores.setdefault(id(g), {"nombre": _nombre_visible(g), "commits": 0, "merges": 0,
                                           "documentos": 0, "es_responsable": g in responsables})
            a["commits" if tipo == "commit" else "merges" if tipo == "merge" else "documentos"] += 1
        nombres_resp = [g.nombre for g in responsables]
        otros = [a["nombre"] for a in autores.values() if not a["es_responsable"]]

        if not codigo:
            resultado = "sin_codigo"
            mensaje = ("No se puede verificar: el título no empieza con un código (por ejemplo, "
                       "TA-022) para buscarlo en los commits.")
        elif not encontradas:
            resultado = "sin_evidencia"
            quien = f"por {_lista(nombres_resp)}" if nombres_resp else "por el responsable"
            mensaje = (f"No está lo dicho {quien} ni en ningún entregable de otro compañero: "
                       f"ningún commit ni documento menciona {_CODIGO.search(t['tarea']).group(0)}.")
        elif not responsables:
            resultado = "sin_responsable"
            mensaje = f"La tarea no tiene responsable en Notion; está subida por {_lista(otros)}."
        elif any(g in responsables for g, tipo, _ in propias):
            resultado = "respaldada"
            de_resp = [m for m in propias if m[0] in responsables]
            mensaje = f"Hecha por el responsable: {len(de_resp)} " + (
                "evidencia la menciona." if len(de_resp) == 1 else "evidencias la mencionan.")
            otros_propios = sorted({_nombre_visible(g) for g, tipo, _ in propias if g not in responsables})
            if otros_propios:
                mensaje += f" También aportó {_lista(otros_propios)}."
        elif propias:
            resultado = "subida_por_otro"
            subieron = sorted({_nombre_visible(g) for g, tipo, _ in propias})
            mensaje = (f"No está hecho por el integrante asignado ({_lista(nombres_resp)}), "
                       f"pero está subido por {_lista(subieron)}.")
        else:
            resultado = "solo_integracion"
            integro = sorted({_nombre_visible(g) for g, tipo, _ in encontradas})
            mensaje = (f"Solo aparece en la integración (merge) hecha por {_lista(integro)}; "
                       f"no hay commits de {_lista(nombres_resp)} que mencionen la tarea.")

        resumen["listas"] += 1
        resumen[resultado] += 1
        for g in responsables:
            r = por_grupo.setdefault(id(g), _resumen_vacio())
            r["listas"] += 1
            r[resultado] += 1
        if resultado in ("subida_por_otro", "sin_responsable"):
            for g in {id(g): g for g, tipo, _ in propias}.values():
                por_grupo.setdefault(id(g), _resumen_vacio())["subidas_para_otros"] += 1

        evidencia = sorted(
            ({"tipo": tipo, "autor": _nombre_visible(g),
              "id": e.get("sha") or e.get("id"), "texto": e.get("mensaje") or e.get("nombre"),
              "fecha": e.get("fecha")} for g, tipo, e in encontradas),
            key=lambda x: x["fecha"] or "", reverse=True,
        )
        salida.append({
            "id": t["id"], "tarea": t["tarea"], "codigo": codigo,
            "responsables": nombres_resp, "resultado": resultado, "mensaje": mensaje,
            "autores": sorted(autores.values(), key=lambda a: (not a["es_responsable"], a["nombre"].lower())),
            "evidencia": evidencia[:10],
            "evidencia_total": len(evidencia),
        })

    orden = {r: i for i, r in enumerate(("sin_evidencia", "subida_por_otro", "solo_integracion",
                                          "sin_responsable", "sin_codigo", "respaldada"))}
    salida.sort(key=lambda x: (orden[x["resultado"]], x["codigo"] or "~", x["tarea"] or ""))
    return {"resumen": resumen, "tareas": salida, "por_grupo": por_grupo}
