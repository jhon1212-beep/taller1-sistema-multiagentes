# UNIT-05 — Regla R5: coherencia mensaje–archivos del commit

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Regla R5: posible incoherencia entre el mensaje de un commit y los archivos que modifica.

**Entorno:** La regla R5 revisa cada commit de la última semana y marca solo casos objetivos: el commit no cambia contenido, dice agregar pruebas pero no toca archivos de prueba, dice implementar algo pero solo modifica documentación, o nombra un archivo que no modificó. La regla es determinista; Gemini o la plantilla solo redactan la explicación, nunca deciden.

**Condiciones iniciales / casos:**

1.  Se revisaron 7 commits incoherentes: sin cambios de contenido (2), dicen agregar pruebas sin archivos de prueba (2), solo documentación (2) y nombra un archivo que no modificó (1)

2.  Se revisaron 12 commits coherentes, entre ellos «feat: login con JWT», «docs: actualiza README», un merge, «chore: limpieza», «Create test» y mensajes con mayúsculas distintas en el nombre del archivo

3.  Se revisaron merges y commits sin detalle de archivos

4.  Se revisó un commit con una lista larga de archivos

5.  Se ejecutó el motor con commits incoherentes dentro y fuera de la última semana

6.  Se ejecutó el motor con el dataset, que no trae detalle de archivos

7.  Se generó la explicación con la plantilla

8.  Se armó el prompt de Gemini

9.  Se ejecutó el grafo con una alerta R5

10. Se leyó el detalle de un commit con el cliente de GitHub

11. Se simuló un fallo al pedir el detalle de un commit

12. Se apagó la lectura del detalle por configuración

13. Se guardó un corte con una alerta R5 y se consultó

## 2. Datos técnicos

### Parámetros

- Mensaje del commit

- Lista de archivos modificados

- Líneas agregadas y eliminadas

- Si el commit es un merge

- Fecha del commit respecto al corte

### Respuesta de otros módulos

Para las pruebas del cliente y del adaptador de GitHub se simulan las respuestas de la API. La prueba de guardado usa el repositorio SQL de supervisión.

### Método de Prueba

Se usaron tablas de decisión: para cada tipo de incoherencia se probaron casos que sí deben marcarse y casos parecidos que no (falsos positivos), además de casos de error del cliente de GitHub.

### Módulos

Módulo de supervisión: coherencia.py (revisar_commit), motor_indicadores.py, adaptadores de plantilla y Gemini; módulo de evidencias: cliente y adaptador de GitHub. Archivo: tests/unit/test_r5_coherencia_commits.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_r5_coherencia_commits.py -v». La salida de la terminal se guardó tal como aparece (30 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

### Dependencias o relación con otros casos de prueba

Se apoya en el motor de reglas del escenario 4 y en la seudonimización del escenario 6.

En la aplicación, la alerta R5 se muestra en el escenario 7 del Documento de Pruebas de Integración.

## 3. Salidas

Con la entrada **1** los 7 commits **reciben** un motivo que incluye el mensaje original y la razón (por ejemplo, «dice agregar pruebas» o «solo se modificó documentación»). Con la entrada **2** los 12 commits coherentes **no reciben** motivo.

Con la entrada **3** los merges y commits sin detalle **no se evalúan**; con la entrada **4** el motivo resume la lista de archivos. Con la entrada **5** R5 **solo se emite** para los commits incoherentes de la última semana, y con la entrada **6** las alertas del dataset no cambian.

Con las entradas **7, 8 y 9** el motivo llega a la plantilla y al prompt de Gemini, la plantilla no acusa al estudiante y el grafo envía el motivo **sin nombres reales**.

Con las entradas **10 a 13** el cliente lee archivos, líneas y si es merge; si el detalle falla el adaptador **continúa** sin él; el detalle se puede apagar; y la alerta R5 se guarda y se consulta con su motivo.

Los **30 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 11: Prueba parametrizada de commits incoherentes

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 12: Ejecución de las pruebas de la regla R5

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_r5_coherencia_commits.py`](codigo/test_r5_coherencia_commits.py) (original: `tests/unit/test_r5_coherencia_commits.py`)

## 5. Resultado

**30/30 aprobados.** 30 de 30 casos aprobados.
