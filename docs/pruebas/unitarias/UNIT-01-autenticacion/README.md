# UNIT-01 — Contrato de autenticación (HU-001)

**Tipo:** Pruebas unitarias · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Contrato del servicio de autenticación del docente (HU-001): inicio de sesión, token y cierre de sesión.

**Entorno:** El módulo de autenticación define un contrato (iniciar sesión, obtener el docente a partir del token y cerrar sesión) que cumplen tanto el servicio real como el servicio de demostración. Estas pruebas verifican ese contrato sobre el servicio de demostración, sin base de datos ni red.

**Condiciones iniciales / casos:**

1.  Se inició sesión con el correo y la contraseña de demostración correctos

2.  Se inició sesión con el correo en mayúsculas y con espacios alrededor

3.  Se inició sesión con un correo registrado y una contraseña incorrecta («mala»)

4.  Se inició sesión con un correo que no existe (nadie@demo.test) y la contraseña de demostración

5.  Se inició sesión con el correo y la contraseña vacíos

6.  Se inició sesión con un docente marcado como inactivo

7.  Se consultó el docente con un token que el servicio no emitió

8.  Se cerró la sesión y se volvió a cerrar con el mismo token

9.  Se consultó el docente con un token cuya sesión ya expiró

10. Se iniciaron dos sesiones seguidas con el mismo docente

## 2. Datos técnicos

### Parámetros

- Correo del docente

- Contraseña

- Token de sesión

- Estado activo o inactivo del docente

- Tiempo de expiración de la sesión

### Respuesta de otros módulos

No interviene ningún otro módulo: se prueba el servicio de autenticación aislado. Las excepciones esperadas son CredencialesInvalidas y SesionInvalida, definidas en el dominio del módulo.

### Método de Prueba

Se usó la partición de equivalencia (credenciales válidas, credenciales inválidas, docente inactivo, token inválido o vencido) y la prueba parametrizada de pytest para que las tres combinaciones de credenciales incorrectas usen exactamente la misma aserción.

### Módulos

Módulo de autenticación del backend: dominio (CredencialesInvalidas, SesionInvalida) y adaptador de demostración del servicio. Archivo de prueba: tests/unit/test_autenticacion_contrato.py.

### Hardware y Software

Para la realización de la prueba se ejecutaron las pruebas unitarias del backend en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22 y PostgreSQL 16.15 local, sobre la rama main del repositorio actualizada al 27/11/2026.

Durante la ejecución estuvo definida la variable DATABASE_URL hacia una base local de pruebas con las migraciones aplicadas (alembic upgrade head), por lo que las pocas pruebas que guardan datos se ejecutaron contra PostgreSQL y ninguna quedó omitida.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini: los clientes externos se reemplazan por objetos simulados dentro de cada prueba.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/unit/test_autenticacion_contrato.py -v». La salida de la terminal se guardó tal como aparece (10 casos).

La captura de código muestra una de las pruebas del archivo, tomada directamente del repositorio, para que se vea qué entrada recibe la función y qué resultado se exige.

### Dependencias o relación con otros casos de prueba

No depende de otros casos de prueba.

El mismo contrato se vuelve a comprobar con el servicio real (bcrypt y JWT) en el escenario 6 del Documento de Pruebas de Integración.

## 3. Salidas

Con la entrada **1** el servicio **devuelve** la sesión con su token y los datos del docente. Con la entrada **2** el correo **se normaliza** (minúsculas y sin espacios) y el ingreso es correcto.

Con las entradas **3, 4 y 5** el servicio **no permite** el ingreso y lanza CredencialesInvalidas; el error es el mismo en los tres casos. Con la entrada **6** tampoco permite el ingreso aunque la contraseña sea correcta.

Con las entradas **7 y 9** el servicio **rechaza** el token con SesionInvalida. Con la entrada **8** el primer cierre invalida el token y el segundo no produce error (es idempotente). Con la entrada **10** cada sesión recibe un token distinto.

Los **10 casos** pasaron.

**Capturas de la ejecución:**

Ilustración 1: Prueba parametrizada de credenciales incorrectas

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 2: Ejecución de las pruebas del contrato de autenticación

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_autenticacion_contrato.py`](codigo/test_autenticacion_contrato.py) (original: `tests/unit/test_autenticacion_contrato.py`)

## 5. Resultado

**10/10 aprobados.** 10 de 10 casos aprobados.
