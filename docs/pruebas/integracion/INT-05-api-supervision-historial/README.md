# INT-05 — API de supervisión e historial de cortes (PostgreSQL)

**Tipo:** Pruebas de integración · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** API de supervisión e historial de cortes con PostgreSQL (consolidación, indicadores, alertas e historial).

**Entorno:** La API expone las rutas para ejecutar la supervisión de un proyecto (consolidación), consultar indicadores y alertas de un corte y ver el historial. Cada corte se guarda en PostgreSQL, uno por proyecto y día. Las pruebas usan PostgreSQL real, el inicio de sesión real (bcrypt y JWT) y el dataset de prueba con dos cortes: 06/10/2026 y 12/10/2026.

**Condiciones iniciales / casos:**

1.  Se llamó a las rutas sin token

2.  Otro docente intentó consolidar y ver el historial del proyecto

3.  El docente dueño ejecutó la consolidación

4.  Se consultaron indicadores, alertas e historial

5.  Se enviaron datos inválidos a las rutas

6.  Se midió el tiempo de respuesta de cada ruta en 10 peticiones

7.  Se calculó el día del corte con la zona horaria de Lima

8.  Se guardó dos veces el corte del mismo proyecto y día

9.  Se compararon los valores guardados con la hoja de cálculo del dataset

10. Se pidió el historial con dos cortes

11. Se consultó un corte que no existe

## 2. Datos técnicos

### Parámetros

- Token de sesión del docente dueño y de otro docente

- Proyecto de prueba

- Fechas de corte 06/10/2026 y 12/10/2026 23:59:59 (hora de Lima)

- Fecha de corte inexistente o inválida

### Respuesta de otros módulos

Se comunican las rutas de la API, el módulo de autenticación, el servicio de supervisión con el grafo, y el repositorio SQL de cortes, indicadores y alertas.

### Método de Prueba

Integración con la base de datos real: se envían peticiones HTTP a la aplicación FastAPI (cliente de pruebas) y se revisa tanto la respuesta como lo guardado en PostgreSQL.

### Módulos

Rutas de supervisión de la API, módulo de autenticación (hashear_password, JWT), servicio de supervisión, repositorio SqlSupervisionRepository y modelos ORM. Archivos: tests/integration/test_ta022_supervision_api.py y tests/integration/test_ta018_cutoff_history.py.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22, PostgreSQL 16.15, Node 22.23.4 y Playwright 1.63.0, sobre la rama main del repositorio actualizada al 27/11/2026.

Para las pruebas con base de datos se creó una base local de pruebas y se aplicaron las migraciones (alembic upgrade head); la variable DATABASE_URL apuntó a esa base, por lo que ninguna prueba quedó omitida por falta de PostgreSQL.

Para el escenario 7 se levantó el backend en http://localhost:8000 y el frontend compilado en http://localhost:4174, con el navegador Google Chrome for Testing 153.0.8010.12 de Playwright en modo sin ventana (1280 píxeles de ancho).

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/integration/test_ta022_supervision_api.py tests/integration/test_ta018_cutoff_history.py -v». La salida de la terminal se guardó tal como aparece (11 casos).

La captura de código muestra una de las pruebas del escenario, tomada directamente del repositorio.

Antes de ejecutar se definió DATABASE_URL hacia la base local de pruebas con las migraciones aplicadas.

### Dependencias o relación con otros casos de prueba

Depende de los escenarios 1 y 2 (el grafo que se ejecuta en la consolidación) y del escenario 6 (inicio de sesión).

En la aplicación se comprueba con CP-API2 y CP-API4 del escenario 7.

## 3. Salidas

Con la entrada **1** las rutas **exigen** token. Con la entrada **2** el otro docente recibe **404** (no ve el proyecto). Con las entradas **3 y 4** la consolidación ejecuta el grafo, **guarda** el corte y las rutas devuelven indicadores, alertas e historial.

Con la entrada **5** los errores tienen un mensaje claro. Con la entrada **6** cada ruta responde en **menos de 2 segundos**.

Con la entrada **7** el día del corte usa el calendario local. Con la entrada **8** se guarda **un solo corte** por proyecto y día. Con la entrada **9** los valores **coinciden** con la hoja de cálculo. Con la entrada **10** el historial devuelve los dos cortes en orden, y con la entrada **11** devuelve vacío.

Los **11 casos** pasaron (6 de la API y 5 del historial).

**Capturas de la ejecución:**

Ilustración 9: Prueba de aislamiento: otro docente no ve el proyecto

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 10: Ejecución de las pruebas de la API de supervisión e historial

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_ta022_supervision_api.py`](codigo/test_ta022_supervision_api.py) (original: `tests/integration/test_ta022_supervision_api.py`)
- [`test_ta018_cutoff_history.py`](codigo/test_ta018_cutoff_history.py) (original: `tests/integration/test_ta018_cutoff_history.py`)

## 5. Resultado

**11/11 aprobados.** 11 de 11 casos aprobados.
