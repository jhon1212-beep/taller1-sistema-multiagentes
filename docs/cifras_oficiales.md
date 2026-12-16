# Cifras oficiales del proyecto (15/12/2026)

Cuando una cifra aparece con dos valores en Notion, el informe o el repositorio,
**vale la de esta tabla**. Las anteriores no eran errores: se midieron en otra
fecha, con otro tamaño de muestra o con menos pruebas. Cada fila dice cuál
reemplaza a cuál y por qué.

## Tiempos de lectura de fuentes (T1–T3)

| Medida | Valor oficial | Valor anterior (reemplazado) | Por qué cambió | Fuente oficial |
|---|---|---|---|---|
| T2 lectura paralela (300 ms simulados por fuente) | **314,82 ± 1,79 ms** (n = 30) | 349,5 ± 9,7 ms (n = 5, TA-022, semana 10) | La medición de TA-022 tenía 5 repeticiones e incluía el tiempo de compilar el grafo en la primera; la de `medir_paralelismo.py` hace un calentamiento y 30 repeticiones | `docs/metricas/muestras_paralelismo.csv` |
| T3 lectura secuencial | **901,11 ± 0,30 ms** (n = 30) | 907,6 ± 8,1 ms (n = 5) | Igual que arriba | Igual que arriba |
| T1 grafo sin latencia | **15,76 ± 2,84 ms** (n = 30) | 32,8 ± 7,7 ms (n = 5) | Igual que arriba | Igual que arriba |
| Aceleración T3/T2 | **2,86 veces** | 2,6 veces | Deriva de las dos filas anteriores | Igual que arriba |
| Réplica en otra máquina (misma semilla) | 316,49 ms y 2,85 veces | — | Confirma el valor oficial | `docs/metricas/replica_t1_t3/` |

## Pruebas automatizadas

| Medida | Valor oficial | Valores anteriores (reemplazados) | Por qué cambió | Fuente oficial |
|---|---|---|---|---|
| Suite completa de pytest (backend), con PostgreSQL 16 | **558 aprobadas, 7 omitidas, 3 hallazgos (xfail), 0 fallidas; 568 en total** | 377 aprobadas y 22 omitidas (TA-052, semana 12); 454 aprobadas (cuaderno de métricas, 09/12/2026); 505 aprobadas y 26 omitidas (sin PostgreSQL, 15/12/2026) | Entre la semana 12 y el 09/12 se añadieron pruebas (R5, R6, caja negra, correcciones): 377 → 454. El 15/12 se añadieron 37 pruebas de seguridad, y con PostgreSQL se ejecutan 19 pruebas que antes se omitían por falta de base: 505 → 558 | `docs/pruebas/regresion_2026-12-15/` (`log_pytest.txt`, `junit.xml`) |
| Omitidas que quedan | **7**: 6 casos bloqueados de CP-01 a CP-08 (funciones fuera del alcance) y CP-10 (requiere credenciales reales) | 22 y 26 | Ya no se omiten las pruebas que solo necesitaban PostgreSQL | Igual que arriba |
| E2E Playwright (modo demostración) | 18 de 18 | — | Sin cambios | `docs/sprint2/Semana12_Castro_TA-032_TA-051_TA-052.docx` |

**Regla para Notion y el informe:** usar 314,82 ms y 2,86 veces para el
paralelismo, y 558 aprobadas / 7 omitidas / 0 fallidas para la suite. Las cifras
349,5 ms, 377 y 454 pueden citarse solo como historia, con su fecha.
