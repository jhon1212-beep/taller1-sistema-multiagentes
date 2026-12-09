# INT-03 — Casos CP-12 a CP-19 automatizados

**Tipo:** Pruebas de integración · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Casos de prueba CP-12 a CP-19 del plan de pruebas, automatizados.

**Entorno:** Cada caso del plan de pruebas tiene una prueba con su código en el nombre, para que el reporte de pytest muestre cada caso en su fila. Usan los componentes reales (Supervisor, motor, explicadores y Agente de Validación) con el dataset de prueba, sin red, sin claves y sin base de datos. El ejecutor del navegador del Agente de Validación se reemplaza por uno simulado.

**Condiciones iniciales / casos:**

1.  CP-12: tarea vencida (R1)

2.  CP-13: tarea en curso sin ediciones (R2)

3.  CP-14: repositorio sin commits (R3)

4.  CP-15: carpeta de Drive sin cambios (R4)

5.  CP-16: texto enviado a Gemini

6.  CP-17: validación funcional con un resultado PASS y otro FAIL

7.  CP-18: GitHub no responde durante el corte

8.  CP-19: Gemini responde con error 429

## 2. Datos técnicos

### Parámetros

- Dataset de prueba

- Fecha de corte 12/10/2026 23:59:59 (hora de Lima)

- Referencias repo-demo, base-demo y folder-demo

- Resultado simulado de la validación (PASS o FAIL)

- Fuente caída y error 429 de Gemini

### Respuesta de otros módulos

Se comunican el Supervisor, los agentes de fuente, el motor de reglas, los generadores de explicación y el Agente de Validación con su repositorio de resultados en memoria.

### Método de Prueba

Pruebas basadas en el plan de pruebas: cada CP se traduce en una prueba con datos controlados y un resultado esperado fijo.

### Módulos

Módulo de supervisión (grafo, motor, adaptadores de explicación) y módulo de validación (Agente de Validación con ejecutor simulado y repositorio en memoria). Archivo: tests/integration/test_cp12_cp19.py.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22, PostgreSQL 16.15, Node 22.23.4 y Playwright 1.63.0, sobre la rama main del repositorio actualizada al 27/11/2026.

Para las pruebas con base de datos se creó una base local de pruebas y se aplicaron las migraciones (alembic upgrade head); la variable DATABASE_URL apuntó a esa base, por lo que ninguna prueba quedó omitida por falta de PostgreSQL.

Para el escenario 7 se levantó el backend en http://localhost:8000 y el frontend compilado en http://localhost:4174, con el navegador Google Chrome for Testing 153.0.8010.12 de Playwright en modo sin ventana (1280 píxeles de ancho).

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/integration/test_cp12_cp19.py -v». La salida de la terminal se guardó tal como aparece (8 casos).

La captura de código muestra una de las pruebas del escenario, tomada directamente del repositorio.

### Dependencias o relación con otros casos de prueba

Depende de los escenarios 1 y 2.

CP-17 se ejecuta con el navegador real en el escenario 7 (CP-API5).

## 3. Salidas

Con las entradas **CP-12 a CP-15** cada regla **genera** su alerta con la evidencia que la originó.

Con la entrada **CP-16** el prompt **no lleva nombres reales**. Con la entrada **CP-17** los dos resultados **se registran** y se pueden consultar.

Con la entrada **CP-18** GitHub queda en «fallo», **no se genera** R3 y las demás fuentes siguen funcionando (sí aparecen R1 y R4). Con la entrada **CP-19** se usa la plantilla y cada alerta queda marcada.

Los **8 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 5: Prueba de CP-18: una fuente caída no dispara alertas de inactividad

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 6: Ejecución de CP-12 a CP-19

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)

## 5. Resultado

**8/8 aprobados.** 8 de 8 casos aprobados.
