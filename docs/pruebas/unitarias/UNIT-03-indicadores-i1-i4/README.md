# UNIT-03 — Indicadores I1–I4 a la fecha de corte (CP-11)

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Cálculo de los indicadores I1 a I4 del proyecto a una fecha de corte (CP-11).

**Entorno:** El motor de indicadores recibe las evidencias de un proyecto y una fecha de corte, y calcula: I1 porcentaje de tareas completadas, I2 porcentaje de tareas pendientes, I3 número de tareas vencidas e I4 días sin actividad. El cálculo es determinista y no usa inteligencia artificial.

**Condiciones iniciales / casos:**

1.  Se calcularon los indicadores del dataset de prueba y se compararon con la hoja de cálculo

2.  Se cambió la fecha de corte

3.  Se calcularon los indicadores de un proyecto sin tareas

4.  Se puso una tarea en curso con fecha límite el mismo día del corte y otra con fecha límite el día anterior

5.  Se evaluó un proyecto sin actividad

6.  Se envió la fecha de corte sin hora («2026-10-12») y sin zona horaria («2026-10-12T23:59:59»)

7.  Se enviaron las evidencias como objetos del dominio en vez de diccionarios

## 2. Datos técnicos

### Parámetros

- Lista de evidencias (tareas, commits y documentos)

- Fecha de corte (por defecto 12/10/2026 23:59:59, hora de Lima)

- Estado y fecha límite de cada tarea

### Respuesta de otros módulos

No interviene ningún otro módulo. Los valores esperados se compararon con la hoja de cálculo hecha a mano para el dataset de prueba.

### Método de Prueba

Se usó el análisis de valores límite sobre la fecha límite de las tareas (mismo día y día anterior al corte) y casos de borde (proyecto sin tareas y sin actividad). Los resultados esperados vienen de un cálculo manual independiente del código.

### Módulos

Módulo de supervisión: motor_indicadores.py (calcular_indicadores, evaluar, evaluar_reglas). Archivo: tests/unit/test_motor_indicadores.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_motor_indicadores.py -v». La salida de la terminal se guardó tal como aparece (7 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

La captura de la aplicación se tomó el mismo día al ejecutar la supervisión del proyecto de prueba (escenario 7 del Documento de Pruebas de Integración).

### Dependencias o relación con otros casos de prueba

No depende de otros casos de prueba.

Las reglas del escenario 4 usan la misma fecha de corte y la misma forma de las evidencias.

## 3. Salidas

Con la entrada **1** los valores **coinciden** con la hoja de cálculo (CP-11). Con la entrada **2** los indicadores cambian según la nueva fecha de corte.

Con la entrada **3** I1 e I2 quedan **vacíos** (no se divide entre cero). Con la entrada **4** la tarea que vence el mismo día del corte **no cuenta** como vencida (I3 = 0) y la del día anterior **sí** (I3 = 1).

Con la entrada **5** se generan las alertas R3 y R4 sin evidencia asociada. Con la entrada **6** el motor **rechaza** las dos fechas (ValueError). Con la entrada **7** el resultado es el mismo que con diccionarios.

Los **7 casos** pasaron. En la aplicación, estos mismos indicadores se muestran en las tarjetas del Dashboard (I1 40 %, I2 60 %, I3 4, I4 0 para el proyecto de prueba).

**Capturas de la ejecución:**

Ilustración 5: Prueba del límite de vencimiento en el día del corte

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 6: Ejecución de las pruebas del motor de indicadores

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 7: Indicadores I1 a I4 mostrados en el Dashboard de la aplicación

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_motor_indicadores.py`](codigo/test_motor_indicadores.py) (original: `tests/unit/test_motor_indicadores.py`)

## 5. Resultado

**7/7 aprobados.** 7 de 7 casos aprobados.
