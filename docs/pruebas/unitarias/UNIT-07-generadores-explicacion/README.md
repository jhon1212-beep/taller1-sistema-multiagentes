# UNIT-07 — Generadores de explicación: Gemini, plantilla y lote (CP-19)

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Generadores de explicación de alertas: Gemini, plantilla de respaldo y solicitud por lote (CP-19).

**Entorno:** Cada alerta lleva una explicación en lenguaje natural. El sistema la pide a Gemini en una sola solicitud por proyecto y corte; si Gemini responde con error 429 (límite de cuota), no responde o devuelve algo que no calza con las alertas, se usa una plantilla fija y se marca el origen «plantilla» en cada alerta.

**Condiciones iniciales / casos:**

1.  Se armó el prompt de una alerta y se revisó su contenido

2.  Gemini devolvió un texto correcto

3.  Gemini devolvió una respuesta vacía

4.  Se hicieron varias llamadas seguidas a Gemini

5.  Se clasificaron tres errores: límite de cuota, «429 RESOURCE_EXHAUSTED» y falta de respuesta

6.  Gemini respondió con error 429 en una explicación individual

7.  Gemini respondió bien y se revisó el registro de respaldos

8.  Se pidieron las explicaciones de 3 alertas por lote

9.  Se revisó el prompt del lote

10. Se pidió el lote sin alertas

11. Gemini devolvió el arreglo dentro de un bloque de código o con texto antes

12. Gemini devolvió 4 respuestas que no calzan: menos elementos, un elemento vacío, texto sin JSON y un objeto en vez de arreglo

13. Gemini respondió con error 429 al pedir el lote

14. Gemini devolvió una respuesta incompleta

15. Se usó un generador que no soporta lotes

16. Se configuró el razonamiento reducido por variable de entorno

## 2. Datos técnicos

### Parámetros

- Lista de alertas del corte

- Fecha de corte

- Contexto seudonimizado de cada alerta

- Respuesta simulada de Gemini (texto, arreglo JSON o error)

- Variable de razonamiento reducido

### Respuesta de otros módulos

Gemini se simula con un objeto falso dentro de la prueba: no se gasta cuota ni se usa una clave real.

### Método de Prueba

Se usaron dobles de prueba (Gemini simulado) para provocar cada tipo de respuesta y de error, y partición de equivalencia sobre las respuestas posibles (correcta, vacía, mal formada, incompleta, error de cuota).

### Módulos

Módulo de supervisión: adaptadores gemini.py, plantilla.py y resilient.py (ResilientExplanationGenerator, classify_error) y explicacion.py (explicar_en_lote). Archivos: tests/unit/test_explanation_generators.py y tests/unit/test_ta046_gemini_por_lote.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_explanation_generators.py tests/unit/test_ta046_gemini_por_lote.py -v». La salida de la terminal se guardó tal como aparece (22 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

### Dependencias o relación con otros casos de prueba

Usa la seudonimización del escenario 6.

El respaldo con plantilla se vuelve a comprobar con el grafo completo en CP-19 (escenario 3 del Documento de Pruebas de Integración).

## 3. Salidas

Con las entradas **1 a 4** el prompt lleva la regla, la fecha de corte y la evidencia seudonimizada; el texto se marca como «gemini»; una respuesta vacía **se rechaza**; y entre llamadas se espera para respetar 5 solicitudes por minuto.

Con la entrada **5** los dos primeros errores se clasifican como **límite de cuota** y el tercero como error. Con las entradas **6 y 7** el 429 usa la plantilla y marca la alerta, y una respuesta correcta no registra respaldo.

Con las entradas **8 a 11** se hace **una sola llamada** para las 3 alertas y en orden, el prompt lleva cada alerta con su índice y solo seudónimos, sin alertas **no se llama** a Gemini, y el arreglo se acepta aunque venga envuelto.

Con las entradas **12 a 14** las respuestas que no calzan **se rechazan**, el 429 usa la plantilla para las 3 alertas y registra cada respaldo, y una respuesta incompleta no asigna mal las explicaciones. Con las entradas **15 y 16** el generador sin lote se usa alerta por alerta y el razonamiento reducido se toma de la variable.

Los **22 casos** pasaron (9 de generadores y 13 del lote).

**Capturas de la ejecución:**

Ilustración 15: Prueba del error 429 en la solicitud por lote

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 16: Ejecución de las pruebas de los generadores de explicación

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_explanation_generators.py`](codigo/test_explanation_generators.py) (original: `tests/unit/test_explanation_generators.py`)
- [`test_ta046_gemini_por_lote.py`](codigo/test_ta046_gemini_por_lote.py) (original: `tests/unit/test_ta046_gemini_por_lote.py`)

## 5. Resultado

**22/22 aprobados.** 22 de 22 casos aprobados.
