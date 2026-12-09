# UNIT-02 — Referencias de fuentes y lectura de Notion/Drive de otros equipos

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Conversión de las referencias de las fuentes y lectura de Notion y Drive de cualquier equipo.

**Entorno:** En el formulario del proyecto el docente pega enlaces de GitHub, Notion y Google Drive. Antes de consultar cada API el sistema debe extraer de esos enlaces el identificador que la API necesita. Además, cada equipo organiza su Notion y su Drive a su manera (plantilla en inglés, otros nombres de estado, subcarpetas), y los agentes deben leerlos igual.

**Condiciones iniciales / casos:**

1.  Se convirtió el enlace del repositorio en sus formas: URL, URL terminada en .git, URL con /tree/main, «propietario/repositorio» y la referencia «dataset:1»

2.  Se convirtió el enlace de la base de Notion copiado del navegador, con espacio de trabajo, con formato UUID y el identificador solo

3.  Se convirtió el enlace de la carpeta de Drive compartido, con /u/0/, con ?id= y el identificador solo

4.  Se leyó una base de Notion hecha con la plantilla en inglés

5.  Se leyó una base de Notion cuyo estado es de tipo «select» y con columnas de otro nombre

6.  Se normalizaron 14 nombres de estado: Listo, Done, Completed, Terminado, En curso, In progress, En revisión, Sin empezar, Not started, Por hacer, To-do, Bloqueado, texto vacío y sin valor

7.  Se recorrió una carpeta de Drive con subcarpetas y un archivo repetido

8.  Se leyó una carpeta de Drive con más archivos que el máximo configurado

9.  Se guardó una tarea con un estado que el sistema no conoce

10. Se leyó una base de Notion que está en el espacio de trabajo de otro equipo

## 2. Datos técnicos

### Parámetros

- Enlace o nombre del repositorio de GitHub

- Enlace de la base de tareas de Notion

- Enlace de la carpeta de Google Drive

- Nombre del estado de la tarea en Notion

- Estructura de carpetas de Drive y máximo de archivos

### Respuesta de otros módulos

No se llama a las API reales: las respuestas de Notion y Drive se simulan dentro de la prueba con datos de la misma forma que devuelven esas API.

### Método de Prueba

Se usaron clases de equivalencia para los formatos de enlace y para los nombres de estado (español, inglés, valores no reconocidos y vacíos), y casos límite para Drive (subcarpetas, duplicados y máximo de archivos).

### Módulos

Módulo de evidencias: referencias.py (repositorio_github, base_notion, carpeta_drive), cliente de Notion (normalizar_estado), cliente de Drive y validación de estado del repositorio SQL de supervisión. Archivos: tests/unit/test_referencias_fuentes.py y tests/unit/test_fuentes_otros_equipos.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_referencias_fuentes.py tests/unit/test_fuentes_otros_equipos.py -v». La salida de la terminal se guardó tal como aparece (23 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

### Dependencias o relación con otros casos de prueba

No depende de otros casos de prueba.

Los agentes de GitHub, Notion y Drive usan estas funciones antes de consultar cada API, por lo que este escenario es base del escenario 1 del Documento de Pruebas de Integración.

## 3. Salidas

Con las entradas **1, 2 y 3** todas las formas del enlace **devuelven** el mismo identificador (por ejemplo, «jhon1212-beep/taller1-sistema-multiagentes» para el repositorio).

Con las entradas **4 y 5** las tareas **se leen** igual que con la plantilla del equipo. Con la entrada **6** «Done», «Completed» y «Terminado» se convierten en «Listo»; «In progress» y «En revisión» en «En curso»; «Not started», «Por hacer» y «To-do» en «Sin empezar»; «Bloqueado», el texto vacío y la ausencia de valor quedan **sin estado**.

Con la entrada **7** se cuentan los documentos de las subcarpetas **sin contar las carpetas** ni repetir archivos, y con la entrada **8** se respeta el máximo. Con la entrada **9** el estado desconocido **se guarda vacío** y el corte no falla. Con la entrada **10** se usa el token registrado para la base del otro equipo y, si no hay uno, el token del grupo.

Los **23 casos** pasaron (3 de referencias y 20 de fuentes de otros equipos).

**Capturas de la ejecución:**

Ilustración 3: Prueba parametrizada de estados equivalentes de Notion

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 4: Ejecución de las pruebas de referencias y fuentes de otros equipos

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_referencias_fuentes.py`](codigo/test_referencias_fuentes.py) (original: `tests/unit/test_referencias_fuentes.py`)
- [`test_fuentes_otros_equipos.py`](codigo/test_fuentes_otros_equipos.py) (original: `tests/unit/test_fuentes_otros_equipos.py`)

## 5. Resultado

**23/23 aprobados.** 23 de 23 casos aprobados.
