# Réplica de T1–T3 en otra máquina con la misma semilla

| Prueba | Condición del CSV | Qué mide |
|---|---|---|
| T1 | `grafo_sin_latencia` | Tiempo del grafo completo con el dataset TA-017, sin red |
| T2 | `lectura_paralela` | Lectura de las tres fuentes en paralelo con 300 ms simulados por fuente |
| T3 | `lectura_secuencial` | Lectura de las tres fuentes una tras otra con 300 ms por fuente |

## Cómo se repitió

`backend/scripts/medir_paralelismo.py` acepta ahora `--seed` (por defecto 2026),
que fija `random` y `PYTHONHASHSEED`, y escribe junto al CSV un `.entorno.json`
con la semilla, la versión de Python, el sistema operativo y los núcleos. El
cálculo no usa números aleatorios: el dataset es fijo y sus identificadores se
derivan con SHA-1, así que la semilla solo garantiza que nada cambie entre máquinas.

```bash
PYTHONHASHSEED=2026 python backend/scripts/medir_paralelismo.py --n 30 --seed 2026 \
  --salida docs/metricas/replica_t1_t3/muestras_linux_seed2026.csv
python docs/metricas/replica_t1_t3/comparar_replica.py
```

| Corrida | Máquina | Python | Fecha |
|---|---|---|---|
| Original | Laptop del equipo (Windows), `docs/metricas/muestras_paralelismo.csv` | 3.12 | 12/2026 |
| Réplica 1 y 2 | Linux x86_64, 2 núcleos (entorno en la nube, distinto del equipo) | 3.12.3 | 15/12/2026 |

## Resultado (`comparacion.md`)

| Prueba | Original (media ± DE, ms) | Réplica 1 | Réplica 2 |
|---|---|---|---|
| T1 grafo sin latencia | 15,76 ± 2,84 | 17,41 ± 4,04 | 16,21 ± 3,04 |
| T2 lectura paralela | 314,83 ± 1,79 | 316,49 ± 2,96 | 316,10 ± 2,41 |
| T3 lectura secuencial | 901,11 ± 0,30 | 901,42 ± 0,48 | 901,50 ± 0,68 |
| Aceleración T3/T2 | 2,86 | 2,85 | 2,85 |
| Mann-Whitney (T3 > T2, unilateral) | U = 900, p = 1,49 × 10⁻¹¹ | U = 900, p = 1,50 × 10⁻¹¹ | U = 900, p = 1,51 × 10⁻¹¹ |

La exactitud del motor fue la misma en las tres corridas: 6 de 6 y 7 de 7 alertas,
4 de 4 indicadores por proyecto. T2 y T3 difieren menos de 2 ms (0,5 %) entre
máquinas y la aceleración se mantiene en 2,85–2,86. T1 varía entre 15,8 y 17,4 ms
porque depende de la velocidad del procesador. La conclusión de la prueba de
hipótesis no cambia. El valor p bilateral del informe (2,98 × 10⁻¹¹) es el doble
del unilateral de esta tabla.

**Pendiente opcional:** repetir en la laptop de otro integrante con el mismo
comando y añadir su CSV a esta carpeta; `comparar_replica.py` lo incluye solo.
