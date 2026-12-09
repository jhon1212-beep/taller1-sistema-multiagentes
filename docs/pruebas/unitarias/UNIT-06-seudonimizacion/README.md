# UNIT-06 — Seudonimización antes de Gemini

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Seudonimización de los nombres de los integrantes antes de enviar datos a Gemini.

**Entorno:** Antes de pedir a Gemini que redacte una explicación, el sistema reemplaza los nombres reales de los integrantes por alias («Member 1», «Member 2», …). El docente sigue viendo los nombres reales en la aplicación; solo el texto que sale hacia Gemini va seudonimizado.

**Condiciones iniciales / casos:**

1.  Se pidieron alias para varios autores en un orden dado

2.  Se pidió alias para un autor desconocido y para una evidencia sin autor

3.  Se limpió un texto con nombres completos y con partes del nombre sueltas

4.  Se limpió un texto con palabras que contienen un nombre dentro (sin ser el nombre)

5.  Se limpió un texto con una parte del nombre que comparten dos integrantes

6.  Se armó el contexto de una alerta a partir de su evidencia

## 2. Datos técnicos

### Parámetros

- Lista de integrantes del proyecto

- Texto a limpiar

- Autor de cada evidencia

- Campos de la evidencia que se envían como contexto

### Respuesta de otros módulos

No se llama a Gemini; se prueba solo la clase Pseudonymizer.

### Método de Prueba

Se usó la partición de equivalencia para los tipos de aparición de un nombre (completo, parcial, dentro de otra palabra, compartido) y casos sin autor.

### Módulos

Módulo de supervisión: pseudonymizer.py (Pseudonymizer, GENERIC_NAME, NO_AUTHOR); dominio de evidencias. Archivo: tests/unit/test_pseudonymizer.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_pseudonymizer.py -v». La salida de la terminal se guardó tal como aparece (6 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

### Dependencias o relación con otros casos de prueba

No depende de otros casos de prueba.

Es requisito del escenario 7 (el prompt de Gemini debe llevar solo seudónimos) y de CP-16 en el Documento de Pruebas de Integración.

## 3. Salidas

Con la entrada **1** los alias son **estables** y siguen el orden de aparición. Con la entrada **2** **nunca se devuelve** un nombre real.

Con la entrada **3** «Revisión de Elena Ríos con Carlos; falta que León apruebe» queda como «Revisión de Member 1 con Member 2; falta que Member 2 apruebe». Con la entrada **4** las palabras que solo contienen un nombre **no se modifican**.

Con la entrada **5** la parte compartida se reemplaza por un marcador genérico. Con la entrada **6** el contexto **solo lleva** campos seguros de la evidencia.

Los **6 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 13: Prueba de reemplazo de nombres completos y partes del nombre

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 14: Ejecución de las pruebas de seudonimización

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_pseudonymizer.py`](codigo/test_pseudonymizer.py) (original: `tests/unit/test_pseudonymizer.py`)

## 5. Resultado

**6/6 aprobados.** 6 de 6 casos aprobados.
