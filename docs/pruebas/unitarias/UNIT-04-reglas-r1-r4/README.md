# UNIT-04 — Reglas de alerta R1–R4

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Evaluación de las reglas de alerta R1 a R4 sobre el dataset de prueba.

**Entorno:** Las reglas generan alertas a partir de las evidencias: R1 tarea vencida, R2 tarea en curso sin ediciones por más de 7 días, R3 repositorio sin commits recientes y R4 carpeta de Drive sin cambios por más de 14 días. Cada alerta debe enlazar a la evidencia que la originó. El dataset tiene dos proyectos: el 1 activo y el 2 estancado.

**Condiciones iniciales / casos:**

1.  Se calcularon los indicadores del proyecto 1

2.  Se evaluaron las alertas del proyecto 1

3.  Se calcularon los indicadores del proyecto 2

4.  Se evaluaron las alertas del proyecto 2

5.  Se revisó a qué evidencia enlazan R3 y R4

6.  Se comparó el archivo JSON del dataset con el resultado del motor

7.  Se revisó que toda alerta tenga una evidencia de origen

8.  Se evaluó un proyecto sin tareas

9.  Se evaluó un proyecto sin evidencias

10. Se agregaron evidencias con fecha posterior al corte

11. Se evaluó R1 con una tarea en «Listo» y con una tarea sin fecha límite

12. Se evaluó R2 con una tarea editada exactamente 7 días antes del corte y otra 1 segundo antes de ese límite

13. Se evaluó R4 con un documento modificado exactamente 14 días antes del corte y otro 1 segundo antes de ese límite, y R3 con un proyecto que solo tiene una tarea

## 2. Datos técnicos

### Parámetros

- Evidencias de los dos proyectos del dataset

- Fecha de corte 13/10/2026 04:59:59 UTC (12/10/2026 23:59:59 en Lima)

- Umbral de 7 días para R2 y de 14 días para R4

### Respuesta de otros módulos

Se usa el adaptador del dataset para cargar las evidencias, sin consultar las API reales. Los valores esperados se calcularon a mano a partir del dataset.

### Método de Prueba

Se usó el análisis de valores límite en los umbrales de R2 (7 días, con diferencia de 1 segundo) y R4 (14 días), y comparación con resultados calculados a mano para el dataset completo.

### Módulos

Módulo de supervisión: motor.py (calcular_indicadores, evaluar, evaluar_reglas); módulo de evidencias: adaptador del dataset y dominio (Evidencia, EvidenciaNotion, EvidenciaDrive). Archivo: tests/unit/test_motor_reglas.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_motor_reglas.py -v». La salida de la terminal se guardó tal como aparece (13 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

### Dependencias o relación con otros casos de prueba

Usa el mismo cálculo de indicadores del escenario 3.

Las alertas que se generan aquí son las que se explican en el escenario 7 y las que se integran en los escenarios 2 y 3 del Documento de Pruebas de Integración.

## 3. Salidas

Con las entradas **1 a 4** los indicadores y las alertas de los dos proyectos **coinciden** con los valores calculados a mano. Con la entrada **6** el JSON del dataset y el motor dan el mismo resultado.

Con las entradas **5 y 7** cada alerta **tiene** su evidencia de origen; R3 y R4 enlazan a la evidencia más reciente de su fuente.

Con la entrada **8** I1 e I2 quedan vacíos; con la entrada **9** I4 queda vacío y **no se generan** alertas; con la entrada **10** las evidencias posteriores al corte **se ignoran**.

Con la entrada **11** R1 **no se dispara**. Con la entrada **12** solo la tarea que pasa el límite por 1 segundo genera R2; la que está justo en 7 días no. Con la entrada **13** solo el documento que pasa el límite genera R4, y R3 no enlaza a ninguna evidencia cuando no hay commits.

Los **13 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 8: Prueba del umbral de 7 días de la regla R2

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 9: Ejecución de las pruebas del motor de reglas

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 10: Alertas R1 y R2 del proyecto de prueba en el Dashboard

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_motor_reglas.py`](codigo/test_motor_reglas.py) (original: `tests/unit/test_motor_reglas.py`)

## 5. Resultado

**13/13 aprobados.** 13 de 13 casos aprobados.
