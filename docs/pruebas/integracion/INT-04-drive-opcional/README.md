# INT-04 — Proyecto sin carpeta de Drive

**Tipo:** Pruebas de integración · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Proyecto supervisado sin carpeta de Google Drive (Drive opcional).

**Entorno:** La carpeta de Google Drive es opcional en el registro del proyecto. Un proyecto con solo GitHub y Notion debe supervisarse sin errores, sin alertas de Drive y con la fuente marcada como «no configurada».

**Condiciones iniciales / casos:**

1.  Se ejecutó el corte sin referencia de Drive

2.  Se revisaron las alertas del corte

3.  Se compararon los indicadores de tareas con los del corte con Drive

4.  Se revisó el consolidado

5.  Se guardó el corte en PostgreSQL y se consultó

## 2. Datos técnicos

### Parámetros

- Referencias solo de GitHub y Notion (dataset:1)

- Fecha de corte 12/10/2026 23:59:59 (hora de Lima)

### Respuesta de otros módulos

Se comunican el grafo del Supervisor, el motor de reglas y, en la última prueba, el repositorio de cortes en PostgreSQL y la consulta del corte guardado.

### Método de Prueba

Prueba de una configuración alternativa: se repite el flujo de supervisión quitando una de las fuentes y se compara con el flujo completo.

### Módulos

Módulo de supervisión: grafo del Supervisor, sources.py (build_source_adapters, build_explainer) y repositorio SQL de cortes. Archivo: tests/integration/test_drive_opcional.py.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22, PostgreSQL 16.15, Node 22.23.4 y Playwright 1.63.0, sobre la rama main del repositorio actualizada al 27/11/2026.

Para las pruebas con base de datos se creó una base local de pruebas y se aplicaron las migraciones (alembic upgrade head); la variable DATABASE_URL apuntó a esa base, por lo que ninguna prueba quedó omitida por falta de PostgreSQL.

Para el escenario 7 se levantó el backend en http://localhost:8000 y el frontend compilado en http://localhost:4174, con el navegador Google Chrome for Testing 153.0.8010.12 de Playwright en modo sin ventana (1280 píxeles de ancho).

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/integration/test_drive_opcional.py -v». La salida de la terminal se guardó tal como aparece (5 casos).

La captura de código muestra una de las pruebas del escenario, tomada directamente del repositorio.

### Dependencias o relación con otros casos de prueba

Depende del escenario 1.

En la aplicación se comprueba con CP-API6 del escenario 7.

## 3. Salidas

Con la entrada **1** Drive queda en «no_configurada», **sin error** y sin evidencias de Drive. Con la entrada **2** **no hay** alerta R4 ni alertas de Drive.

Con la entrada **3** los indicadores de tareas **no cambian**. Con la entrada **4** el consolidado informa Drive como no configurada. Con la entrada **5** el corte **se guarda y se consulta** sin errores.

Los **5 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 7: Prueba del estado «no configurada» de Drive

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 8: Ejecución de las pruebas de Drive opcional

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_drive_opcional.py`](codigo/test_drive_opcional.py) (original: `tests/integration/test_drive_opcional.py`)

## 5. Resultado

**5/5 aprobados.** 5 de 5 casos aprobados.
