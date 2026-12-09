# UNIT-08 — Estabilidad: reintentos, límite de tiempo, guardado simultáneo

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Estabilidad de los agentes: reintentos, límite de tiempo y guardado simultáneo del corte.

**Entorno:** Las fuentes reales pueden fallar de forma pasajera (error 5xx, 429 o de red) o permanente (credenciales, permisos, referencia inválida). La función call_with_retry reintenta solo los errores pasajeros y corta por tiempo una fuente que no responde, según una política de reintentos (intentos, espera entre intentos y tiempo máximo).

**Condiciones iniciales / casos:**

1.  Se clasificaron 5 errores pasajeros: HTTP 502 y 429 de GitHub, error de red de Notion, TimeoutError y ConnectionError

2.  Se clasificaron 5 errores permanentes: HTTP 404 de GitHub, 401 de Notion, falta de la credencial de Google, referencia no válida y fuente sin respuesta en 90 s

3.  Una función falló una vez y luego respondió

4.  Una función lanzó un error permanente

5.  Una función tardó 3 s con un tiempo máximo de 1 s

6.  Se leyó la política desde variables de entorno

7.  GitHub falló una vez con HTTP 502 dentro del grafo

8.  Una fuente falló en todos los intentos

9.  Una fuente tardó más que el tiempo máximo dentro del grafo

10. Se guardó dos veces el mismo corte al mismo tiempo

## 2. Datos técnicos

### Parámetros

- Tipo de error de la fuente

- Política de reintentos (intentos, espera y tiempo máximo)

- Variables de entorno de la política

- Número de fallos simulados de cada fuente

### Respuesta de otros módulos

Las fuentes se simulan dentro de la prueba. Las tres últimas pruebas ejecutan el grafo del Supervisor con esas fuentes simuladas y la de guardado simultáneo usa el repositorio de cortes.

### Método de Prueba

Se usó la partición de equivalencia entre errores pasajeros y permanentes, y pruebas de tiempo con valores pequeños (1 s y 3 s) para comprobar el corte por tiempo sin alargar la ejecución.

### Módulos

Módulo de supervisión: estabilidad.py (RetryPolicy, SourceTimeout, call_with_retry, is_transient) y grafo del Supervisor. Archivo: tests/unit/test_ta030_estabilidad.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_ta030_estabilidad.py -v». La salida de la terminal se guardó tal como aparece (18 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

### Dependencias o relación con otros casos de prueba

No depende de otros casos de prueba.

El comportamiento ante una fuente caída se comprueba de nuevo en el escenario 1 y en CP-18 (escenario 3) del Documento de Pruebas de Integración.

## 3. Salidas

Con la entrada **1** los 5 errores **se reintentan**; con la entrada **2** los 5 **no se reintentan**.

Con la entrada **3** se reintenta **una vez** y se devuelve el resultado (2 intentos). Con la entrada **4** falla en el **primer intento**. Con la entrada **5** se corta por tiempo. Con la entrada **6** la política queda en 3 intentos, 0,5 s de espera y 30 s de tiempo máximo.

Con la entrada **7** GitHub queda en «ok» con **2 intentos** y Notion y Drive con 1. Con la entrada **8** la fuente queda en «fallo» con sus intentos registrados. Con la entrada **9** la fuente lenta **no detiene** el corte. Con la entrada **10** **no se duplican** las alertas.

Los **18 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 17: Prueba del fallo pasajero de GitHub

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 18: Ejecución de las pruebas de estabilidad

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_ta030_estabilidad.py`](codigo/test_ta030_estabilidad.py) (original: `tests/unit/test_ta030_estabilidad.py`)

## 5. Resultado

**18/18 aprobados.** 18 de 18 casos aprobados.
