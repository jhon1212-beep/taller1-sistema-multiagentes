"""TA-019: motor determinista de indicadores I1-I4 y reglas R1-R5.

No usa LLM ni consulta fuentes: recibe las evidencias ya consolidadas y una
fecha de corte configurable, y devuelve indicadores y alertas (sin explicacion).
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from typing import Any, Iterable, Mapping

from app.modulos.supervision.coherencia import revisar_commit
from app.modulos.supervision.dominio import Alerta, Indicadores

ESTADO_LISTO = "Listo"
ESTADO_EN_CURSO = "En curso"
VENTANA_R2_DIAS = 7   # tarea en curso sin ediciones
VENTANA_R3_DIAS = 7   # repositorio sin commits
VENTANA_R4_DIAS = 14  # carpeta sin documentos modificados
VENTANA_R5_DIAS = 7   # commits revisados: los de la última semana antes del corte


def _campo(evidencia: Any, nombre: str) -> Any:
    """Lee un campo de una Evidencia (dataclass) o de un dict."""
    if isinstance(evidencia, Mapping):
        return evidencia.get(nombre)
    return getattr(evidencia, nombre, None)


def parsear_fecha(valor: str | date | datetime | None, *, fin_de_dia: bool = False) -> datetime | None:
    """Convierte ISO 8601 (o date) a datetime UTC. Una fecha sin hora (p. ej.
    fecha_limite) se toma al inicio del dia, o al final si fin_de_dia=True."""
    if valor is None or valor == "":
        return None
    if isinstance(valor, datetime):
        dt = valor
    elif isinstance(valor, date):
        dt = datetime(valor.year, valor.month, valor.day)
    else:
        texto = str(valor).strip().replace("Z", "+00:00")
        try:
            dt = datetime.fromisoformat(texto)
        except ValueError:
            return None
        if len(texto) == 10 and fin_de_dia:  # solo "YYYY-MM-DD"
            dt = dt + timedelta(days=1) - timedelta(microseconds=1)
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _parsear_corte(fecha_corte: str) -> datetime:
    corte = parsear_fecha(fecha_corte)
    if corte is None or "T" not in str(fecha_corte):
        raise ValueError("fecha_corte debe ser ISO 8601 con zona horaria.")
    if datetime.fromisoformat(str(fecha_corte).replace("Z", "+00:00")).tzinfo is None:
        raise ValueError("fecha_corte debe incluir zona horaria.")
    return corte


def _hasta_corte(evidencias: Iterable[Any], corte: datetime) -> list[Any]:
    """Descarta evidencias posteriores al corte (las sin fecha se conservan)."""
    resultado = []
    for ev in evidencias:
        fecha = parsear_fecha(_campo(ev, "fecha"))
        if fecha is None or fecha <= corte:
            resultado.append(ev)
    return resultado


ESTADO_SIN_CONFIRMAR = "Sin confirmar al corte"


def _tareas_al_corte(evidencias: Iterable[Any], corte: datetime) -> list[Any]:
    """Tareas de Notion que ya existían en la fecha de corte.

    La fecha de cada tarea es su última edición, así que en un corte pasado no sirve
    para saber si existía: una tarea creada antes y editada después (por ejemplo,
    pasada a «Listo») se perdía, y sin tareas I1 e I2 quedaban en «—». Ahora la
    existencia se decide por la fecha de creación (detalle.creada) cuando se conoce.

    Notion no guarda el historial de estados: si una tarea está hoy en «Listo» pero
    se editó después del corte, no se sabe si ya estaba lista ese día. Se cuenta como
    no completada (cota inferior) y no genera R1 ni R2.
    """
    resultado = []
    for ev in evidencias:
        if _campo(ev, "fuente") != "notion":
            continue
        editada = parsear_fecha(_campo(ev, "fecha"))
        creada = parsear_fecha((_campo(ev, "detalle") or {}).get("creada"))
        existia = creada <= corte if creada is not None else (editada is None or editada <= corte)
        if not existia:
            continue
        if editada is not None and editada > corte and _campo(ev, "estado") == ESTADO_LISTO:
            ev = {**(ev if isinstance(ev, Mapping) else vars(ev)), "estado": ESTADO_SIN_CONFIRMAR}
        resultado.append(ev)
    return resultado


def _porcentaje(parte: int, total: int) -> float | None:
    return None if total == 0 else round(parte * 100 / total, 2)


def _dia_de_corte(fecha_corte: str) -> date:
    """Dia calendario del corte en su propia zona horaria (la fecha limite es un dia, no un instante)."""
    return datetime.fromisoformat(str(fecha_corte).replace("Z", "+00:00")).date()


def _vencida(tarea: Any, dia_corte: date) -> bool:
    """No completada y con fecha limite anterior al dia del corte (R1 / I3)."""
    if _campo(tarea, "estado") in (ESTADO_LISTO, ESTADO_SIN_CONFIRMAR):
        return False
    limite = _campo(tarea, "fecha_limite")
    if not limite:
        return False
    try:
        dia = limite if isinstance(limite, date) and not isinstance(limite, datetime) else date.fromisoformat(str(limite)[:10])
    except ValueError:
        return False
    return dia < dia_corte


def _ids_recientes(evidencias: list[Any]) -> list[str]:
    """id_externo de la evidencia mas reciente (RN-003: toda alerta tiene evidencia)."""
    fechadas = [(parsear_fecha(_campo(e, "fecha")), e) for e in evidencias]
    fechadas = [(f, e) for f, e in fechadas if f is not None]
    if not fechadas:
        return []
    return [str(_campo(max(fechadas, key=lambda x: x[0])[1], "id_externo"))]


def calcular_indicadores(evidencias: Iterable[Any], fecha_corte: str) -> Indicadores:
    """I1 % completadas, I2 % pendientes, I3 tareas vencidas, I4 dias sin actividad."""
    corte = _parsear_corte(fecha_corte)
    evidencias = list(evidencias)
    todas = _hasta_corte(evidencias, corte)
    tareas = _tareas_al_corte(evidencias, corte)

    listas = sum(1 for t in tareas if _campo(t, "estado") == ESTADO_LISTO)
    pendientes = len(tareas) - listas  # incluye "Sin empezar" y "En curso"

    fechas = [f for f in (parsear_fecha(_campo(e, "fecha")) for e in todas) if f is not None]
    i4 = None if not fechas else max(0, (corte - max(fechas)).days)

    return {
        "I1": _porcentaje(listas, len(tareas)),
        "I2": _porcentaje(pendientes, len(tareas)),
        "I3": sum(1 for t in tareas if _vencida(t, _dia_de_corte(fecha_corte))),
        "I4": i4,
    }


def evaluar_reglas(evidencias: Iterable[Any], fecha_corte: str) -> list[Alerta]:
    """Evalua R1-R5 y devuelve alertas sin explicacion (la agrega otro componente)."""
    corte = _parsear_corte(fecha_corte)
    evidencias = list(evidencias)
    todas = _hasta_corte(evidencias, corte)
    por_fuente = {f: [e for e in todas if _campo(e, "fuente") == f] for f in ("github", "drive")}
    por_fuente["notion"] = _tareas_al_corte(evidencias, corte)
    alertas: list[Alerta] = []

    def alerta(regla: str, fuente: str, ids: list[str]) -> Alerta:
        return {"regla": regla, "fuente": fuente, "evidencia_ids": ids,
                "explicacion": None, "origen_explicacion": None}  # type: ignore[return-value]

    # R1: tarea no completada con fecha limite anterior al corte
    for t in por_fuente["notion"]:
        if _vencida(t, _dia_de_corte(fecha_corte)):
            alertas.append(alerta("R1", "notion", [str(_campo(t, "id_externo"))]))

    # R2: tarea en curso sin ediciones durante mas de 7 dias
    for t in por_fuente["notion"]:
        editada = parsear_fecha(_campo(t, "fecha"))
        if (_campo(t, "estado") == ESTADO_EN_CURSO and editada is not None
                and corte - editada > timedelta(days=VENTANA_R2_DIAS)):
            alertas.append(alerta("R2", "notion", [str(_campo(t, "id_externo"))]))

    # R3 / R4: ausencia de actividad en la ventana previa al corte
    for regla, fuente, dias in (("R3", "github", VENTANA_R3_DIAS), ("R4", "drive", VENTANA_R4_DIAS)):
        evs = por_fuente[fuente]
        desde = corte - timedelta(days=dias)
        if not any((f := parsear_fecha(_campo(e, "fecha"))) is not None and f >= desde for e in evs):
            alertas.append(alerta(regla, fuente, _ids_recientes(evs)))

    # R5: commit cuyo mensaje no coincide con lo que cambió (coherencia.py)
    desde_r5 = corte - timedelta(days=VENTANA_R5_DIAS)
    for c in por_fuente["github"]:
        fecha = parsear_fecha(_campo(c, "fecha"))
        if fecha is None or fecha < desde_r5:
            continue
        motivo = revisar_commit(
            _campo(c, "descripcion"), _campo(c, "archivos"),
            _campo(c, "adiciones"), _campo(c, "eliminaciones"), bool(_campo(c, "es_merge")),
        )
        if motivo:
            alertas.append({**alerta("R5", "github", [str(_campo(c, "id_externo"))]), "motivo": motivo})

    return alertas


def evaluar(evidencias: Iterable[Any], fecha_corte: str) -> dict:
    """Punto de entrada para TA-015: indicadores + alertas para la fecha de corte."""
    lista = list(evidencias)
    return {
        "indicadores": calcular_indicadores(lista, fecha_corte),
        "alertas": evaluar_reglas(lista, fecha_corte),
    }


# -- R6: tarea sin terminar pasada a una semana posterior ---------------------------
# Regla del docente: si una tarea tomó menos horas, la semana se completa con tareas
# de la semana siguiente (adelantar sí vale), pero una tarea de la semana 1 no se pasa
# a la semana 2 para cuadrar las horas. Se compara el plan de cada tarea con el que
# tenía en el corte anterior (Notion no da el historial de cambios).

def _lunes(valor: str | None) -> date | None:
    fecha = parsear_fecha(valor)
    if fecha is None:
        return None
    dia = fecha.date()
    return dia - timedelta(days=dia.weekday())


def _semana_del_plan(plan: Mapping[str, Any] | None) -> date | None:
    plan = plan or {}
    return _lunes(plan.get("inicio")) or _lunes(plan.get("fin"))


def explicar_r6(tarea: str, antes: date, ahora: date) -> str:
    return (f"La tarea «{tarea}» estaba planificada para la semana del {antes:%d/%m} y ahora figura "
            f"en la semana del {ahora:%d/%m} sin estar terminada. Una tarea no se pasa a una semana "
            "posterior para cuadrar las horas; si la semana tuvo horas libres, se completa con "
            "tareas de la semana siguiente.")


def evaluar_r6(evidencias: Iterable[Any], planes_previos: Mapping[str, Mapping[str, Any]]) -> list[Alerta]:
    """Alertas R6 (con su explicación fija) comparando el plan actual con el anterior."""
    alertas: list[Alerta] = []
    for t in evidencias:
        if _campo(t, "fuente") != "notion" or _campo(t, "estado") == ESTADO_LISTO:
            continue
        id_externo = str(_campo(t, "id_externo"))
        antes = _semana_del_plan(planes_previos.get(id_externo))
        ahora = _semana_del_plan((_campo(t, "detalle") or {}).get("plan"))
        if antes and ahora and ahora > antes:
            alertas.append({
                "regla": "R6", "fuente": "notion", "evidencia_ids": [id_externo],
                "explicacion": explicar_r6(_campo(t, "descripcion") or "sin título", antes, ahora),
                "origen_explicacion": "plantilla",
            })  # type: ignore[arg-type]
    return alertas
