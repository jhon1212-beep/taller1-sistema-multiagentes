# INT-01 — Grafo del Supervisor con agentes GitHub, Notion y Drive (CP-10)

**Tipo:** Pruebas de integración · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Grafo del Agente Supervisor con los agentes de GitHub, Notion y Google Drive (CP-10).

**Entorno:** El Agente Supervisor está construido con LangGraph: recibe el proyecto y la fecha de corte, envía en paralelo la consulta a los tres agentes de fuente, y luego consolida las evidencias. Cada agente usa un adaptador que en estas pruebas se reemplaza por una fuente simulada que registra con qué datos fue llamada.

**Condiciones iniciales / casos:**

1.  Se revisó la forma del grafo (nodos y conexiones)

2.  Se ejecutó el grafo con las tres fuentes funcionando

3.  Se enviaron evidencias con fecha posterior al corte

4.  Notion lanzó un error de conexión («Notion no responde»)

5.  Una fuente no tenía adaptador o no tenía referencia

6.  Una fuente obligatoria no tenía referencia

7.  Se ejecutó el grafo sin ningún adaptador

8.  Se enviaron evidencias duplicadas y de otro proyecto

9.  Se envió una fecha de corte inválida

10. Se ejecutó el grafo de supervisión y se revisó la consolidación de las tres fuentes sin duplicados

11. Se revisó que cada agente consulte su referencia junto con el id del proyecto

12. Se revisó que no se mezclen evidencias de otro proyecto

13. Una fuente falló y se revisó que el grafo continúe

14. Se enviaron referencias incompletas

## 2. Datos técnicos

### Parámetros

- Proyecto y referencias de las tres fuentes

- Fecha de corte 12/10/2026 23:59:59 (hora de Lima)

- Adaptadores de cada fuente (respuesta correcta, error o ausencia)

- Evidencias de otros proyectos y duplicadas

### Respuesta de otros módulos

Se comunican el nodo Supervisor, los nodos de los tres agentes (mediante envío paralelo) y el nodo de consolidación. El resultado final es el informe consolidado del corte.

### Método de Prueba

Integración de arriba hacia abajo: se ejecuta el grafo completo y las fuentes externas se reemplazan por dobles de prueba que registran sus llamadas, para comprobar la secuencia de mensajes y el manejo de fallos.

### Módulos

Módulo de supervisión: grafo/supervisor.py (build_supervisor_graph, build_supervisor_input, to_consolidated_report), grafo/construir_grafo.py y grafo/estado.py; módulo de evidencias: dominio y adaptador falso. Archivos: tests/integration/test_supervisor_graph.py y tests/integration/test_grafo_supervision.py.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22, PostgreSQL 16.15, Node 22.23.4 y Playwright 1.63.0, sobre la rama main del repositorio actualizada al 27/11/2026.

Para las pruebas con base de datos se creó una base local de pruebas y se aplicaron las migraciones (alembic upgrade head); la variable DATABASE_URL apuntó a esa base, por lo que ninguna prueba quedó omitida por falta de PostgreSQL.

Para el escenario 7 se levantó el backend en http://localhost:8000 y el frontend compilado en http://localhost:4174, con el navegador Google Chrome for Testing 153.0.8010.12 de Playwright en modo sin ventana (1280 píxeles de ancho).

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/integration/test_supervisor_graph.py tests/integration/test_grafo_supervision.py -v». La salida de la terminal se guardó tal como aparece (14 casos).

La captura de código muestra una de las pruebas del escenario, tomada directamente del repositorio.

### Dependencias o relación con otros casos de prueba

Usa la conversión de referencias y la estabilidad probadas en los escenarios 2 y 8 del Documento de Pruebas Unitarias.

Es la base de los escenarios 2, 3, 4 y 5 de este documento.

## 3. Salidas

Con las entradas **1 y 2** el grafo sigue el patrón Supervisor, **invoca a los tres agentes** y devuelve un consolidado con estado «ok». Con la entrada **3** las evidencias posteriores al corte **se descartan** y se cuentan.

Con la entrada **4** solo Notion queda en «fallo» con el error «ConnectionError: Notion no responde», y GitHub y Drive **continúan** y aportan sus evidencias. Con las entradas **5, 6 y 7** la fuente sin adaptador o sin referencia queda en fallo **sin ser llamada**, y ninguna queda pendiente.

Con la entrada **8** la consolidación **elimina** los duplicados y las evidencias de otros proyectos. Con la entrada **9** el grafo **se detiene** antes de llamar a las fuentes.

Con las entradas **10 a 14** el grafo de supervisión consolida las tres fuentes sin duplicados, pasa la referencia y el proyecto a cada agente, no mezcla proyectos, continúa si una fuente falla y rechaza referencias incompletas.

Los **14 casos** pasaron (9 del Supervisor y 5 del grafo de supervisión).

**Capturas de la ejecución:**

Ilustración 1: Prueba de una fuente caída sin detener a las demás

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 2: Ejecución de las pruebas del grafo del Supervisor

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_supervisor_graph.py`](codigo/test_supervisor_graph.py) (original: `tests/integration/test_supervisor_graph.py`)
- [`test_grafo_supervision.py`](codigo/test_grafo_supervision.py) (original: `tests/integration/test_grafo_supervision.py`)

## 5. Resultado

**14/14 aprobados.** 14 de 14 casos aprobados.
