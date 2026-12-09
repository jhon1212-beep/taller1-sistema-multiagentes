# INT-06 — API de autenticación y de proyectos

**Tipo:** Pruebas de integración · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** API de autenticación y de proyectos (HU-001, HU-002, CP-04, CP-05 y CP-08).

**Entorno:** El inicio de sesión real guarda la contraseña con bcrypt y entrega un token JWT; las rutas de proyectos toman el docente del token y solo muestran sus proyectos. Estas pruebas recorren las rutas HTTP completas con el servicio real; los repositorios de docentes y proyectos se usan en memoria para no depender de la base.

**Condiciones iniciales / casos:**

1.  Se inició sesión con credenciales correctas

2.  Se inició sesión con contraseña incorrecta, con un correo inexistente y con un docente inactivo

3.  Se revisó cómo se guarda la contraseña

4.  Se consultó el docente con un token vigente, uno expirado y uno manipulado o firmado con otro secreto

5.  Se cerró la sesión dos veces

6.  Se configuró un secreto JWT corto

7.  Se usaron las rutas /auth/login, /auth/me y /auth/logout

8.  Se usaron las rutas de proyectos sin token y con dos docentes distintos (CP-08)

9.  Se registró un proyecto con todos los campos (CP-04)

10. Se registró un proyecto sin nombre (CP-05), sin integrantes, sin una fuente obligatoria, con fechas invertidas y con una URL pública que no es http

11. Se registró un proyecto sin Drive y luego se quitó Drive al editar

12. Se consultó, editó y desactivó un proyecto, y se consultó uno que no existe

## 2. Datos técnicos

### Parámetros

- Correo y contraseña del docente

- Token JWT (vigente, expirado, manipulado o firmado con otro secreto)

- Longitud del secreto JWT

- Datos del proyecto: nombre, curso, fechas, integrantes, fuentes, URL pública y elemento a verificar

### Respuesta de otros módulos

Se comunican las rutas /auth y /proyectos, el servicio de autenticación real, el servicio de proyectos y sus repositorios.

### Método de Prueba

Integración por rutas HTTP con el cliente de pruebas de FastAPI, usando partición de equivalencia en los datos del formulario y en los tokens.

### Módulos

Módulo de autenticación (rutas, ServicioAutenticacionReal, hashear_password) y módulo de proyectos (rutas, ServicioProyectos, RepositorioProyectosMemoria). Archivos: tests/test_autenticacion_real.py y tests/test_proyectos.py.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22, PostgreSQL 16.15, Node 22.23.4 y Playwright 1.63.0, sobre la rama main del repositorio actualizada al 27/11/2026.

Para las pruebas con base de datos se creó una base local de pruebas y se aplicaron las migraciones (alembic upgrade head); la variable DATABASE_URL apuntó a esa base, por lo que ninguna prueba quedó omitida por falta de PostgreSQL.

Para el escenario 7 se levantó el backend en http://localhost:8000 y el frontend compilado en http://localhost:4174, con el navegador Google Chrome for Testing 153.0.8010.12 de Playwright en modo sin ventana (1280 píxeles de ancho).

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió una terminal en la raíz del repositorio y se ejecutó «python -m pytest tests/test_autenticacion_real.py tests/test_proyectos.py -v». La salida de la terminal se guardó tal como aparece (27 casos).

La captura de código muestra una de las pruebas del escenario, tomada directamente del repositorio.

### Dependencias o relación con otros casos de prueba

El contrato del servicio se probó antes en el escenario 1 del Documento de Pruebas Unitarias.

Es requisito de los escenarios 5 y 7, porque todas las rutas exigen sesión.

## 3. Salidas

Con la entrada **1** se devuelve el JWT del docente. Con la entrada **2** se devuelve **el mismo error** en los tres casos. Con la entrada **3** la contraseña se guarda con **bcrypt** y nunca en texto plano.

Con la entrada **4** solo el token vigente es aceptado. Con la entrada **5** el cierre de sesión invalida el token y es idempotente. Con la entrada **6** el secreto corto **se rechaza**. Con la entrada **7** el login incorrecto da **401** sin revelar si el correo existe.

Con la entrada **8** sin token se recibe **401** y cada docente **solo ve** sus proyectos (el otro recibe 404). Con la entrada **9** el proyecto se guarda con todos sus campos (201). Con la entrada **10** ninguno de esos proyectos **se guarda**. Con la entrada **11** Drive es opcional y se puede quitar.

Con la entrada **12** el proyecto se ve y se edita (si el nombre nuevo está vacío se conserva el original); al desactivarlo desaparece del listado pero no se borra, y el inexistente da 404.

Los **27 casos** pasaron (15 de autenticación y 12 de proyectos).

**Capturas de la ejecución:**

Ilustración 11: Prueba de CP-08: rutas protegidas y aisladas por docente

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 12: Ejecución de las pruebas de autenticación y proyectos

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`test_autenticacion_real.py`](codigo/test_autenticacion_real.py) (original: `tests/test_autenticacion_real.py`)
- [`test_proyectos.py`](codigo/test_proyectos.py) (original: `tests/test_proyectos.py`)

## 5. Resultado

**27/27 aprobados.** 27 de 27 casos aprobados.
