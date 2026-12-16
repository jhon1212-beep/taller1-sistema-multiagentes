"""Compara la corrida original de T1–T3 (Windows) con las réplicas en otra máquina.

Uso desde la raíz: python docs/metricas/replica_t1_t3/comparar_replica.py
"""
from pathlib import Path
import pandas as pd
from scipy import stats

BASE = Path(__file__).resolve().parent
ORIG = BASE.parent / "muestras_paralelismo.csv"
CORRIDAS = {"original (laptop del equipo)": ORIG}
CORRIDAS.update({f"réplica Linux {p.stem.split('_')[-1]}": p for p in sorted(BASE.glob("muestras_linux_*.csv"))})
T = {"grafo_sin_latencia": "T1", "lectura_paralela": "T2", "lectura_secuencial": "T3"}

filas = []
for nombre, ruta in CORRIDAS.items():
    df = pd.read_csv(ruta)
    for cond, g in df.groupby("condicion"):
        filas.append({"corrida": nombre, "prueba": T[cond], "condicion": cond, "n": len(g),
                      "media_ms": round(g.ms.mean(), 2), "de_ms": round(g.ms.std(ddof=1), 2),
                      "mediana_ms": round(g.ms.median(), 2), "p95_ms": round(g.ms.quantile(.95), 2)})
    par, sec = df[df.condicion == "lectura_paralela"].ms, df[df.condicion == "lectura_secuencial"].ms
    u = stats.mannwhitneyu(sec, par, alternative="greater")
    filas.append({"corrida": nombre, "prueba": "T3/T2", "condicion": "aceleracion",
                  "n": len(par), "media_ms": round(sec.mean() / par.mean(), 2), "de_ms": None,
                  "mediana_ms": None, "p95_ms": f"Mann-Whitney U={u.statistic:.0f}, p={u.pvalue:.2e}"})
res = pd.DataFrame(filas)
print(res.to_markdown(index=False))
res.to_csv(BASE / "comparacion.csv", index=False)
