"""Revisión independiente del oráculo TA-017.

Recalcula I1–I4 y R1–R4 a partir de las evidencias crudas de proyecto_demo.json,
leyendo SOLO las definiciones escritas (docs/tecnica.md, Product Backlog v6.0 y
notas de TA-019). No importa ningún módulo de la aplicación, para no heredar
errores del motor ni del generador del dataset.

Uso desde la raíz: python docs/pruebas/oraculo/revision_independiente.py
Sale con código 1 si algún valor no coincide con el oráculo.
"""
from __future__ import annotations

import json
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
DATASET = ROOT / "backend/app/modulos/evidencias/dataset/proyecto_demo.json"


def ts(texto: str) -> datetime:
    return datetime.fromisoformat(texto.replace("Z", "+00:00")).astimezone(timezone.utc)


def revisar(datos: dict) -> tuple[dict, dict]:
    corte = ts(datos["fecha_corte"])
    dia_corte = corte.date()                          # R1: se compara con el día del corte en UTC
    indicadores, alertas = {}, {}
    for pid in sorted({e["proyecto_id"] for e in datos["evidencias"]}):
        evs = [e for e in datos["evidencias"] if e["proyecto_id"] == pid and ts(e["fecha"]) <= corte]
        tareas = [e for e in evs if e["fuente"] == "notion"]
        n = len(tareas)
        listo = sum(t["estado"] == "Listo" for t in tareas)
        pend = sum(t["estado"] in ("Sin empezar", "En curso") for t in tareas)
        vencidas = [t for t in tareas if t["estado"] != "Listo" and t.get("fecha_limite")
                    and date.fromisoformat(t["fecha_limite"]) < dia_corte]
        ultima = max(ts(e["fecha"]) for e in evs)
        indicadores[str(pid)] = {
            "I1": round(100 * listo / n, 1),          # % de tareas Listo
            "I2": round(100 * pend / n, 1),           # % Sin empezar o En curso (backlog v6.0)
            "I3": len(vencidas),                      # tareas vencidas sin terminar
            "I4": (corte - ultima).days,              # días desde la última evidencia de cualquier fuente
        }
        a = [("R1", "notion", t["id_externo"]) for t in vencidas]
        a += [("R2", "notion", t["id_externo"]) for t in tareas
              if t["estado"] == "En curso" and corte - ts(t["fecha"]) > timedelta(days=7)]
        for regla, fuente, dias in (("R3", "github", 7), ("R4", "drive", 14)):
            propias = sorted((e for e in evs if e["fuente"] == fuente), key=lambda e: ts(e["fecha"]))
            if propias and not any(ts(e["fecha"]) >= corte - timedelta(days=dias) for e in propias):
                a.append((regla, fuente, propias[-1]["id_externo"]))
        alertas[str(pid)] = sorted(a)
    return indicadores, alertas


def main() -> int:
    datos = json.loads(DATASET.read_text(encoding="utf-8"))
    ind, ale = revisar(datos)
    esperadas = {p: sorted((a["regla"], a["fuente"], a["evidencia_id"]) for a in lista)
                 for p, lista in datos["alertas_esperadas"].items()}
    ok = True
    print(f"Fecha de corte: {datos['fecha_corte']}\n")
    print("| Proyecto | Indicador | Oráculo | Revisión independiente | Coincide |\n|---|---|---|---|---|")
    for p, valores in datos["indicadores_esperados"].items():
        for k, v in valores.items():
            igual = float(v) == float(ind[p][k]); ok &= igual
            print(f"| {p} | {k} | {v} | {ind[p][k]} | {'Sí' if igual else 'NO'} |")
    print("\n| Proyecto | Alertas del oráculo | Alertas recalculadas | Coinciden |\n|---|---|---|---|")
    for p in esperadas:
        igual = esperadas[p] == ale[p]; ok &= igual
        fmt = lambda l: ", ".join(f"{r}:{i[:12]}" for r, _, i in l)
        print(f"| {p} | {len(esperadas[p])} ({fmt(esperadas[p])}) | {len(ale[p])} ({fmt(ale[p])}) | {'Sí' if igual else 'NO'} |")
    print("\nResultado:", "el oráculo coincide con la revisión independiente" if ok else "HAY DIFERENCIAS")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
