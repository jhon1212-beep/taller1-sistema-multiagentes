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
| Original (`docs/metricas/muestras_paralelismo.csv`) | Contenedor Linux en la nube de una sesión de Claude Code (commit `2110177`, con la marca `Co-Authored-By: Claude`). El script de entonces no guardaba el entorno | No registrado | 02/12/2026 |
| Réplica 1 y 2 | Otro contenedor Linux x86_64 en la nube, 2 núcleos, de otra sesión (ver los `.entorno.json`) | 3.12.3 | 15/12/2026 |

**Corrección (16/12/2026).** Una versión anterior de esta tabla decía que la
corrida original se hizo en una laptop del equipo con Windows. El historial de Git
no lo respalda: las muestras se subieron en el mismo commit que creó el script,
hecho en una sesión de Claude Code en la nube. Las tres corridas se hicieron, por
tanto, en contenedores Linux distintos pero del mismo tipo. Para que la réplica sea
en una máquina realmente diferente falta la corrida en la laptop de un integrante
(siguiente sección).

## Réplica en la laptop de un integrante (pendiente)

Desde la raíz del repositorio, con el entorno del backend instalado
(`pip install -r backend/requirements.txt -r backend/requirements-agentes.txt pandas scipy tabulate`),
en PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File docs/metricas/replica_t1_t3/replicar_en_mi_pc.ps1
```

El script usa la misma semilla (2026), guarda `muestras_<usuario>_seed2026.csv`
con su `.entorno.json` (Windows, versión de Python, núcleos) y regenera
`comparacion.md` y `comparacion.csv`, que suman la nueva corrida sin tocar nada más. Después se
suben los tres archivos con un commit.

## Resultado (`comparacion.md`)

| Prueba | Original (media ± DE, ms) | Réplica 1 | Réplica 2 |
|---|---|---|---|
| T1 grafo sin latencia | 15,76 ± 2,84 | 17,41 ± 4,04 | 16,21 ± 3,04 |
| T2 lectura paralela | 314,82 ± 1,79 | 316,49 ± 2,96 | 316,10 ± 2,41 |
| T3 lectura secuencial | 901,11 ± 0,30 | 901,42 ± 0,48 | 901,50 ± 0,68 |
| Aceleración T3/T2 | 2,86 | 2,85 | 2,85 |
| Mann-Whitney (T3 > T2, unilateral) | U = 900, p = 1,49 × 10⁻¹¹ | U = 900, p = 1,50 × 10⁻¹¹ | U = 900, p = 1,51 × 10⁻¹¹ |

La exactitud del motor fue la misma en las tres corridas: 6 de 6 y 7 de 7 alertas,
4 de 4 indicadores por proyecto. T2 y T3 difieren menos de 2 ms (0,5 %) entre
máquinas y la aceleración se mantiene en 2,85–2,86. T1 varía entre 15,8 y 17,4 ms
porque depende de la velocidad del procesador. La conclusión de la prueba de
hipótesis no cambia. El valor p bilateral del informe (2,98 × 10⁻¹¹) es el doble
del unilateral de esta tabla.

La réplica en la laptop de un integrante (sección anterior) sigue pendiente y es la
que cierra la observación con una máquina distinta en hardware y sistema operativo.
