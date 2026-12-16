"""Muestras crudas del tiempo del grafo y de la lectura de fuentes (paralela vs. secuencial).

Usa el proyecto de demostración de TA-017 y no consume cuota de servicios externos.
Escribe docs/metricas/muestras_paralelismo.csv, que el cuaderno
docs/metricas/analisis_metricas.ipynb usa para la prueba estadística.

Uso desde la raíz del repositorio:
    python backend/scripts/medir_paralelismo.py --n 30 --delay 0.3 --seed 2026

T1 = grafo_sin_latencia, T2 = lectura_paralela, T3 = lectura_secuencial.
El cálculo no usa números aleatorios: el dataset TA-017 es fijo y sus identificadores
se derivan con SHA-1. La semilla se fija igual (random, PYTHONHASHSEED) para que la
corrida sea repetible en cualquier máquina y queda escrita junto a las muestras.
"""
from __future__ import annotations

import argparse
import json
import platform
import random
import csv
import os
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
os.environ.setdefault("SUPERVISION_SOURCES", "dataset")
os.environ.setdefault("SUPERVISION_EXPLAINER", "template")

from measure_supervision_metrics import DelayedSource, accuracy, run_graph_timed  # noqa: E402

from app.modulos.supervision.sources import build_source_adapters  # noqa: E402

SALIDA = ROOT / "docs" / "metricas" / "muestras_paralelismo.csv"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--n", type=int, default=30, help="repeticiones por condición")
    parser.add_argument("--delay", type=float, default=0.3, help="latencia simulada por fuente (s)")
    parser.add_argument("--seed", type=int, default=2026, help="semilla fija para random y PYTHONHASHSEED")
    parser.add_argument("--salida", type=Path, default=SALIDA, help="CSV de salida")
    args = parser.parse_args()
    random.seed(args.seed)
    os.environ["PYTHONHASHSEED"] = str(args.seed)

    base = build_source_adapters("dataset")
    lentas = {s: DelayedSource(a, args.delay) for s, a in base.items()}
    filas = []
    run_graph_timed(base, 1)  # calentamiento: la primera ejecución compila el grafo
    for i in range(args.n):
        filas.append(("grafo_sin_latencia", i + 1, round(run_graph_timed(base, 1), 2)))
        filas.append(("lectura_paralela", i + 1, round(run_graph_timed(lentas, 1), 2)))
        inicio = time.perf_counter()
        for adaptador in lentas.values():
            adaptador.obtener_evidencias("dataset:1", 1)
        filas.append(("lectura_secuencial", i + 1, round((time.perf_counter() - inicio) * 1000, 2)))

    salida = args.salida.resolve()
    salida.parent.mkdir(parents=True, exist_ok=True)
    with salida.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["condicion", "repeticion", "ms"])
        w.writerows(filas)
    exactitud = accuracy()
    entorno = {
        "semilla": args.seed, "n": args.n, "delay_s": args.delay,
        "python": platform.python_version(), "sistema": platform.platform(),
        "procesador": platform.processor() or platform.machine(), "cpus": os.cpu_count(),
    }
    salida.with_suffix(".entorno.json").write_text(json.dumps(entorno, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"{len(filas)} muestras en {salida}")
    print(json.dumps(entorno, ensure_ascii=False))
    for proyecto, r in exactitud.items():
        print(proyecto, r["alertas_esperadas"], r["alertas_obtenidas"], r["precision_pct"],
              r["exhaustividad_pct"], f'{r["indicadores_coinciden"]}/{r["indicadores_total"]}')


if __name__ == "__main__":
    main()
