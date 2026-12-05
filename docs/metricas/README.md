# Validación computacional

| Archivo | Contenido |
|---|---|
| `muestras_paralelismo.csv` | 90 muestras crudas (30 por condición): grafo sin latencia, lectura paralela y lectura secuencial con 300 ms simulados por fuente. Se regenera con `python backend/scripts/medir_paralelismo.py --n 30`. |
| `analisis_metricas.ipynb` | Cuaderno con la prueba de hipótesis, los intervalos de Clopper-Pearson, el resumen de Locust, la trazabilidad backlog–commits y la contribución por integrante. |

Abrir en Google Colab: https://colab.research.google.com/github/jhon1212-beep/taller1-sistema-multiagentes/blob/main/docs/metricas/analisis_metricas.ipynb

Los diagramas del informe técnico (modelo C4, casos de uso, secuencia, comunicación y flujo) están en `docs/diagramas`, con su código fuente en Graphviz (`.dot`) y Mermaid (`.mmd`).
