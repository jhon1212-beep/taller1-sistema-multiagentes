"""Compara la corrida original de T1–T3 con las réplicas en otras máquinas.

Uso desde la raíz: python docs/metricas/replica_t1_t3/comparar_replica.py

La media se calcula en decimal exacto desde el CSV y se redondea al par
(ROUND_HALF_EVEN), el mismo criterio de pandas/numpy en el cuaderno de métricas:
la media exacta de T2 original es 314,825 ms y se publica como 314,82 ms en todos
los documentos (ver docs/cifras_oficiales.md).
"""
from decimal import Decimal, ROUND_HALF_EVEN
from pathlib import Path
import pandas as pd
from scipy import stats

BASE = Path(__file__).resolve().parent
ORIG = BASE.parent / "muestras_paralelismo.csv"
CORRIDAS = {"original (02/12/2026)": ORIG}
CORRIDAS.update({f"réplica {p.stem.removeprefix('muestras_')}": p for p in sorted(BASE.glob("muestras_*.csv"))})
T = {"grafo_sin_latencia": "T1", "lectura_paralela": "T2", "lectura_secuencial": "T3"}


def media_exacta(textos) -> float:
    valores = [Decimal(t) for t in textos]
    return float((sum(valores) / len(valores)).quantize(Decimal("0.01"), rounding=ROUND_HALF_EVEN))


filas = []
for nombre, ruta in CORRIDAS.items():
    texto = pd.read_csv(ruta, dtype={"ms": str})
    df = texto.assign(ms=texto.ms.astype(float))
    for cond, g in df.groupby("condicion"):
        filas.append({"corrida": nombre, "prueba": T[cond], "condicion": cond, "n": len(g),
                      "media_ms": media_exacta(texto[texto.condicion == cond].ms), "de_ms": round(g.ms.std(ddof=1), 2),
                      "mediana_ms": round(g.ms.median(), 2), "p95_ms": round(g.ms.quantile(.95), 2)})
    par, sec = df[df.condicion == "lectura_paralela"].ms, df[df.condicion == "lectura_secuencial"].ms
    u = stats.mannwhitneyu(sec, par, alternative="greater")
    filas.append({"corrida": nombre, "prueba": "T3/T2", "condicion": "aceleracion",
                  "n": len(par), "media_ms": round(sec.mean() / par.mean(), 2), "de_ms": None,
                  "mediana_ms": None, "p95_ms": f"Mann-Whitney U={u.statistic:.0f}, p={u.pvalue:.2e}"})
res = pd.DataFrame(filas)
print(res.to_markdown(index=False))
res.to_csv(BASE / "comparacion.csv", index=False)
