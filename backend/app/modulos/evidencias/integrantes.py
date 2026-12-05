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
from datetime import date, datetime, timedelta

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
        self.notion: str | None = None  # persona de Notion vinculada por el docente
        self.drive: set[str] = set()  # usuarios de Drive vinculados por el docente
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


def _separar(texto: str | None) -> list[str]:
    return [u for u in (x.strip().lstrip("@") for x in (texto or "").split(",")) if u]


def _registrado(item) -> tuple[str, list[str], str | None, list[str]]:
    """«Ana» o {"nombre", "usuarios_github", "nombre_notion", "usuarios_drive"}.

    Devuelve (nombre, usuarios de GitHub, persona de Notion, usuarios de Drive).
    """
    if isinstance(item, dict):
        return ((item.get("nombre") or "").strip(), _separar(item.get("usuarios_github")),
                (item.get("nombre_notion") or "").strip() or None, _separar(item.get("usuarios_drive")))
    return (item or "").strip(), [], None, []


def _clave_nombre(nombre: str) -> str:
    """Nombre exacto, sin tildes ni mayúsculas, para el vínculo confirmado."""
    return " ".join(sorted(_palabras(nombre))) if nombre else ""


def avance_por_integrante(evidencias: list[dict], registrados: list | None = None,
                          hoy: date | None = None, inicio_proyecto: date | None = None) -> dict:
    """Agrupa la evidencia por persona y calcula su avance y participación.

    `evidencias`: dicts con fuente ('notion' | 'github' | 'drive'), id_externo,
    autor, fecha, descripcion, estado, fecha_limite y tipo_archivo.
    `registrados`: integrantes registrados en el proyecto, como nombres o como
    dicts {"nombre", "usuarios_github"}.
    """
    hoy = hoy or date.today()
    grupos: list[_Grupo] = []
    # Vínculos confirmados por el docente: cada identidad de cada fuente -> su integrante.
    por_github: dict[str, _Grupo] = {}
    por_notion: dict[str, _Grupo] = {}
    por_drive: dict[str, _Grupo] = {}

    def vincular(mapa: dict, clave: str, grupo: _Grupo) -> None:
        # Una identidad en dos integrantes es ambigua: no se une a ninguno.
        mapa[clave] = None if clave in mapa and mapa[clave] is not grupo else grupo

    for item in registrados or []:
        nombre, usuarios, persona_notion, usuarios_drive = _registrado(item)
        if not nombre:
            continue
        grupo = _grupo_de(grupos, nombre)
        grupo.registrado = True
        for usuario in usuarios:
            grupo.github.add(usuario)
            vincular(por_github, _clave_github(usuario), grupo)
        if persona_notion:
            grupo.notion = persona_notion
            vincular(por_notion, _clave_nombre(persona_notion), grupo)
        for usuario in usuarios_drive:
            grupo.drive.add(usuario)
            vincular(por_drive, _clave_nombre(usuario), grupo)

    def grupo_vinculado(mapa: dict, clave: str, nombre: str) -> _Grupo:
        grupo = mapa.get(clave)
        if grupo is None:
            return _grupo_de(grupos, nombre)
        grupo.alias.add(nombre)
        return grupo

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
            detalle = e.get("detalle") or {}
            item = {"id": e.get("id_externo"), "tarea": e.get("descripcion"), "estado": e.get("estado"),
                    "fecha_limite": limite_txt, "editada": _iso(e.get("fecha")), "vencida": vencida,
                    "fecha_inicio": detalle.get("fecha_inicio"), "fase": detalle.get("fase"),
                    "puntos": detalle.get("puntos"), "horas_estimadas": detalle.get("horas_estimadas"),
                    "horas_reales": detalle.get("horas_reales"),
                    "adjuntos": detalle.get("adjuntos") or [], "avance": detalle.get("avance") or [],
                    "plan": detalle.get("plan"), "plan_original": detalle.get("plan_original")}
            nombres = _nombres(e.get("autor"))
            if not nombres:
                sin_responsable += 1
                sin_asignar.append(item)
            item["responsables"] = []
            for nombre in nombres:
                grupo = grupo_vinculado(por_notion, _clave_nombre(nombre), nombre)
                grupo.fuentes.add("notion")
                grupo.tareas.append(item)
                item["responsables"].append(grupo)
        elif fuente == "github":
            totales["commits"] += 1
            for nombre in _autor(e.get("autor")):
                grupo = grupo_vinculado(por_github, _clave_github(nombre), nombre)
                grupo.autores_git.add(nombre)
                grupo.fuentes.add("github")
                grupo.commits.append({"sha": e.get("id_externo"), "mensaje": e.get("descripcion"),
                                      "fecha": _iso(e.get("fecha"))})
        elif fuente == "drive":
            totales["documentos"] += 1
            for nombre in _autor(e.get("autor")):
                grupo = grupo_vinculado(por_drive, _clave_nombre(nombre), nombre)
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
            "nombre_notion": g.notion,
            "usuarios_drive": sorted(g.drive, key=str.lower),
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
            "puntos": _sumas(g.tareas, "puntos"),
            "horas": _sumas(g.tareas, "horas_estimadas", "horas_reales"),
            "historia": historia_semanal(g, inicio_proyecto),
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


# -- puntos de historia y horas ------------------------------------------------------
_RESPALDADAS = ("respaldada", "con_documento")


def _redondear(valor: float) -> float:
    return round(valor, 2)


def _sumas(tareas: list[dict], campo: str, campo_real: str | None = None) -> dict | None:
    """Puntos u horas de sus tareas: asignados, de tareas listas y de tareas respaldadas.

    None si ninguna tarea trae el dato (la base no tiene esa columna): no se inventa.
    """
    con_dato = [t for t in tareas if t.get(campo) is not None]
    if not con_dato:
        return None
    salida = {
        "asignadas": _redondear(sum(t[campo] for t in con_dato)),
        "listas": _redondear(sum(t[campo] for t in con_dato if t["estado"] == "Listo")),
        "respaldadas": _redondear(sum(t[campo] for t in con_dato if t.get("resultado") in _RESPALDADAS)),
        "tareas_con_dato": len(con_dato),
    }
    if campo_real:
        reales = [t[campo_real] for t in tareas if t.get(campo_real) is not None]
        salida["reales"] = _redondear(sum(reales)) if reales else None
    return salida


# -- historia semanal («lo que dice frente a lo que hizo», semana a semana) ----------

def _dia(valor) -> date | None:
    if isinstance(valor, datetime):
        return valor.date()
    if isinstance(valor, date):
        return valor
    if not valor:
        return None
    try:
        return date.fromisoformat(str(valor)[:10])
    except ValueError:
        return None


def _lunes(valor) -> date | None:
    dia = _dia(valor)
    return dia - timedelta(days=dia.weekday()) if dia else None


def _semana_plan(plan: dict | None) -> date | None:
    plan = plan or {}
    return _lunes(plan.get("inicio")) or _lunes(plan.get("fin"))


def _plural(n: int, uno: str, varios: str) -> str:
    return f"{n} {uno if n == 1 else varios}"


def _horas_txt(valor: float) -> str:
    return f"{valor:g} h"


def _relato(semana: dict) -> str:
    """Resumen en una frase de lo planificado y lo hecho en la semana."""
    partes = []
    tareas = semana["tareas"]
    if tareas:
        texto = f"Planificó {_plural(len(tareas), 'tarea', 'tareas')}"
        if semana["horas_planificadas"] is not None:
            texto += f" ({_horas_txt(semana['horas_planificadas'])})"
        listas = sum(1 for t in tareas if t["estado"] == "Listo")
        texto += f" y terminó {listas}"
        partes.append(texto)
    hechos = []
    if semana["commits"]:
        hechos.append(_plural(len(semana["commits"]), "commit", "commits"))
    if semana["documentos"]:
        hechos.append(_plural(len(semana["documentos"]), "documento", "documentos"))
    if semana["adjuntos"]:
        hechos.append(_plural(len(semana["adjuntos"]), "adjunto en Notion", "adjuntos en Notion"))
    if hechos:
        partes.append("subió " + (", ".join(hechos[:-1]) + " y " + hechos[-1] if len(hechos) > 1 else hechos[0]))
    if semana["avance"]:
        partes.append(f"escribió {_plural(len(semana['avance']), 'nota de avance', 'notas de avance')}")
    if not partes:
        return "Sin tareas planificadas ni evidencia esta semana."
    frase = "; ".join(partes)
    return frase[0].upper() + frase[1:] + "."


def historia_semanal(g: "_Grupo", inicio_proyecto: date | None = None) -> list[dict]:
    """Semana por semana: tareas planificadas (con horas y puntos) frente a lo subido.

    La semana de una tarea sale de su fecha de inicio o, si no tiene, de su fecha
    límite. Commits, documentos, adjuntos y notas de avance van en la semana de su
    fecha. Si la tarea se movió a una semana posterior desde que apareció por primera
    vez, se marca como postergada (la regla R6 avisa en el corte).
    """
    base = _lunes(inicio_proyecto) if inicio_proyecto else None
    semanas: dict[date, dict] = {}

    def semana(lunes: date) -> dict:
        if lunes not in semanas:
            semanas[lunes] = {"desde": lunes.isoformat(), "hasta": (lunes + timedelta(days=6)).isoformat(),
                              "numero": ((lunes - base).days // 7 + 1) if base else None,
                              "tareas": [], "commits": [], "documentos": [], "adjuntos": [], "avance": []}
        return semanas[lunes]

    for t in g.tareas:
        lunes = _semana_plan(t.get("plan")) or _lunes(t.get("fecha_limite"))
        original = _semana_plan(t.get("plan_original"))
        if lunes:
            semana(lunes)["tareas"].append({
                "id": t["id"], "tarea": t["tarea"], "estado": t["estado"], "resultado": t.get("resultado"),
                "horas_estimadas": t.get("horas_estimadas"), "horas_reales": t.get("horas_reales"),
                "puntos": t.get("puntos"),
                "postergada_desde": original.isoformat() if original and lunes > original else None,
            })
        for a in t.get("adjuntos") or []:
            if _lunes(a.get("fecha")):
                semana(_lunes(a["fecha"]))["adjuntos"].append({**a, "tarea": t["tarea"]})
        for n in t.get("avance") or []:
            if _lunes(n.get("fecha")):
                semana(_lunes(n["fecha"]))["avance"].append({**n, "tarea": t["tarea"]})
    for c in g.commits:
        if _lunes(c["fecha"]):
            semana(_lunes(c["fecha"]))["commits"].append(c)
    for d in g.documentos:
        if _lunes(d["fecha"]):
            semana(_lunes(d["fecha"]))["documentos"].append(d)

    salida = []
    for lunes in sorted(semanas):
        s = semanas[lunes]
        horas = [t["horas_estimadas"] for t in s["tareas"] if t["horas_estimadas"] is not None]
        reales = [t["horas_reales"] for t in s["tareas"] if t["horas_reales"] is not None]
        puntos = [t["puntos"] for t in s["tareas"] if t["puntos"] is not None]
        s["horas_planificadas"] = _redondear(sum(horas)) if horas else None
        s["horas_reales"] = _redondear(sum(reales)) if reales else None
        s["puntos_planificados"] = _redondear(sum(puntos)) if puntos else None
        s["puntos_listos"] = (_redondear(sum(t["puntos"] for t in s["tareas"]
                                             if t["puntos"] is not None and t["estado"] == "Listo"))
                              if puntos else None)
        s["commits"].sort(key=lambda c: c["fecha"] or "")
        s["documentos"].sort(key=lambda d: d["fecha"] or "")
        s["relato"] = _relato(s)
        salida.append(s)
    return salida


# -- verificación de lo declarado en Notion -----------------------------------------
# Código de una tarea: letras, guion y número («TA-022», «HU-4»). Se compara sin los
# ceros a la izquierda, así «TA-22» y «TA-022» son el mismo.
_PREFIJO = r"([A-Za-z]{2,5}(?:-[A-Za-z]{2,5})*)"  # «TA», «EN-UI»
_CODIGO = re.compile(r"\b" + _PREFIJO + r"-0*(\d{1,4})\b")
_CODIGO_INICIAL = re.compile(r"^\W*" + _PREFIJO + r"-0*(\d{1,4})\b")
_MERGE = re.compile(r"^\s*Merge (pull request|branch|remote-tracking branch)\b", re.IGNORECASE)

RESULTADOS = ("respaldada", "con_documento", "subida_por_otro", "solo_integracion", "sin_evidencia",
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

        adjuntos = t.get("adjuntos") or []
        if adjuntos and not [m for m in encontradas if m[1] != "merge"]:
            # Spikes teóricos e investigación: el entregable es un documento adjunto
            # en la tarea de Notion, no un commit.
            resultado = "con_documento"
            autores_adj = sorted({a["autor"] for a in adjuntos if a.get("autor")})
            mensaje = (f"Respaldada con {_plural(len(adjuntos), 'documento adjunto', 'documentos adjuntos')} "
                       "en la tarea de Notion")
            mensaje += f", subido por {_lista(autores_adj)}." if autores_adj else "."
        elif not codigo:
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

        t["resultado"] = resultado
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
            [*({"tipo": tipo, "autor": _nombre_visible(g),
                "id": e.get("sha") or e.get("id"), "texto": e.get("mensaje") or e.get("nombre"),
                "fecha": e.get("fecha")} for g, tipo, e in encontradas),
             *({"tipo": "adjunto", "autor": a.get("autor") or "Notion", "id": t["id"],
                "texto": a.get("nombre"), "fecha": a.get("fecha")} for a in adjuntos)],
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
                                          "sin_responsable", "sin_codigo", "con_documento", "respaldada"))}
    salida.sort(key=lambda x: (orden[x["resultado"]], x["codigo"] or "~", x["tarea"] or ""))
    return {"resumen": resumen, "tareas": salida, "por_grupo": por_grupo}
