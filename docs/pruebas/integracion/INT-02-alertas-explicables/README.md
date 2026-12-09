# INT-02 — Alertas explicables: reglas, seudonimización y explicación

**Tipo:** Pruebas de integración · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Alertas explicables: grafo del Supervisor con motor de reglas, seudonimización y explicación.

**Entorno:** Después de consolidar, el grafo agrega dos nodos: «evaluate», que calcula los indicadores y aplica las reglas, y «explain», que redacta la explicación de cada alerta con Gemini o con la plantilla. Las evidencias vienen del dataset de prueba, cargado con el adaptador del dataset.

**Condiciones iniciales / casos:**

1.  Se revisó que el grafo agregue los nodos de evaluación y explicación después de la consolidación

2.  Se ejecutó el grafo y se revisó la regla R1 (Notion)

3.  Se revisó la regla R2 (Notion)

4.  Se revisó la regla R3 (GitHub)

5.  Se revisó la regla R4 (Drive)

6.  Se revisaron los indicadores del consolidado

7.  Se revisó el texto que se envía a Gemini

8.  Gemini simulado respondió con error 429

9.  Una fuente cayó durante el corte

## 2. Datos técnicos

### Parámetros

- Dataset de prueba (proyecto 2, estancado)

- Fecha de corte 12/10/2026 23:59:59 (hora de Lima)

- Generador de explicación (plantilla, Gemini simulado o Gemini con error 429)

- Fuente caída

### Respuesta de otros módulos

Se comunican el Supervisor, los tres agentes, el motor de indicadores y reglas, el seudonimizador y el generador de explicación con respaldo.

### Método de Prueba

Integración incremental: al grafo ya probado en el escenario 1 se le agregan el motor de reglas y el generador de explicación, y se comprueba que las salidas de un módulo lleguen completas al siguiente.

### Módulos

Módulo de supervisión: grafo/supervisor.py (EVALUATE_NODE, EXPLAIN_NODE), adaptadores gemini.py, plantilla.py y resilient.py; módulo de evidencias: adaptador del dataset. Archivo: tests/integration/test_explainable_alerts.py.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22, PostgreSQL 16.15, Node 22.23.4 y Playwright 1.63.0, sobre la rama main del repositorio actualizada al 27/11/2026.

Para las pruebas con base de datos se creó una base local de pruebas y se aplicaron las migraciones (alembic upgrade head); la variable DATABASE_URL apuntó a esa base, por lo que ninguna prueba quedó omitida por falta de PostgreSQL.

Para el escenario 7 se levantó el backend en http://localhost:8000 y el frontend compilado en http://localhost:4174, con el navegador Google Chrome for Testing 153.0.8010.12 de Playwright en modo sin ventana (1280 píxeles de ancho).

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/integration/test_explainable_alerts.py -v». La salida de la terminal se guardó tal como aparece (9 casos).

La captura de código muestra una de las pruebas del escenario, tomada directamente del repositorio.

### Dependencias o relación con otros casos de prueba

Depende del escenario 1 (grafo del Supervisor).

Usa el motor de reglas, la seudonimización y los generadores probados en los escenarios 4, 6 y 7 del Documento de Pruebas Unitarias.

## 3. Salidas

Con la entrada **1** el grafo tiene los nodos «evaluate» y «explain» después de «consolidate».

Con las entradas **2 a 5** se genera **una alerta por evidencia** con su fuente correcta: R1 con 2 tareas, R2 con 3 tareas, R3 con el commit «31f68efa…» y R4 con 1 archivo; todas tienen explicación de origen «plantilla».

Con la entrada **6** los indicadores **ya no quedan vacíos**. Con la entrada **7** **ningún nombre real** llega a Gemini. Con la entrada **8** se usa la plantilla y **cada alerta queda marcada** con el motivo del respaldo. Con la entrada **9** la fuente caída **no genera** alertas de inactividad.

Los **9 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 3: Prueba parametrizada de una alerta por regla con su evidencia (CP-12 a CP-15)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 4: Ejecución de las pruebas de alertas explicables

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_explainable_alerts.py`](codigo/test_explainable_alerts.py) (original: `tests/integration/test_explainable_alerts.py`)

## 5. Resultado

**9/9 aprobados.** 9 de 9 casos aprobados.
