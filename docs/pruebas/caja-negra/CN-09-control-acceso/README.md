# CN-09 — Control de acceso y manejo de sesión

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Control de acceso a las pantallas y a la API, y manejo de la sesión.

**Entorno:** Las pantallas del sistema exigen haber iniciado sesión. La API recibe el token de sesión en la cabecera Authorization y debe rechazar las peticiones sin token o con un token inválido, y no mostrar a un docente los proyectos de otro. Para esta prueba se registró un segundo docente de prueba (otro.docente@upao.edu.pe) sin proyectos.

**Condiciones iniciales / casos:**

1.  Se abrió la ruta privada \#dashboard sin haber iniciado sesión

2.  Se inició sesión con credenciales válidas

3.  Se recargó la página (F5) con la sesión abierta

4.  Se pulsó «Cerrar sesión»

5.  Se pulsó «Atrás» en el navegador después de cerrar sesión

6.  Se escribió la ruta \#historial en la barra de direcciones después de cerrar sesión

7.  Se pidieron los indicadores de un proyecto a la API sin token

8.  Se pidieron los indicadores con un token inventado

9.  Se pidieron los indicadores con el token del docente dueño del proyecto

10. Se pidieron los indicadores con el token de otro docente

11. Se pidió el listado de proyectos a la API sin token

12. Se pidió el listado de proyectos con el token del otro docente

13. Se pidió desactivar un proyecto a la API sin token

## 2. Datos técnicos

### Parámetros

- Barra de direcciones del navegador (rutas \#dashboard, \#historial)

- Botón Cerrar sesión y botón Atrás del navegador

- Cabecera Authorization de las peticiones a la API

### Respuesta de otros módulos

Se llama al módulo de autenticación del backend y a las rutas de proyectos y de supervisión.

### Método de Prueba

Se usó la partición de equivalencia por tipo de credencial: sin sesión, sesión válida, sesión cerrada, sin token, token inválido, token del dueño y token de otro docente.

### Módulos

Para esta prueba se usó el control de rutas privadas del frontend (App.jsx) y su cliente de API (api.js), el módulo de autenticación del backend (validación del token) y las rutas de proyectos y de supervisión.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para los casos 1 a 6 se usó el navegador. Para los casos 7 a 13 se enviaron peticiones a la API con curl desde la terminal, usando los tokens obtenidos al iniciar sesión con cada docente. En la captura los tokens se muestran como variables para no exponerlos.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere el escenario 1 y los proyectos de los escenarios 2 y 5.

El caso 13 ya no modifica la base: la petición sin token es rechazada.

## 3. Salidas

Para los casos **1, 5 y 6** la aplicación **no permite** el acceso y **muestra** «Debes iniciar sesión para acceder a Mis proyectos.». **Corregido:** el 27/11/2026 debajo aparecía el texto técnico «Estado visual equivalente a acceso no autorizado; no es una respuesta HTTP real.»; se quitó el 27/11/2026.

Con la entrada **2** **permite** el ingreso. Con la entrada **3** la sesión **se mantiene** y sigue en «Mis proyectos». **Corregido:** el 27/11/2026 la sesión se perdía al recargar porque el token se guardaba solo en memoria; desde la corrección se guarda en sessionStorage, que se borra al cerrar la pestaña. Con la entrada **4** vuelve a la pantalla de inicio de sesión.

Con las entradas **7 y 8** la API **no permite** el acceso: responde HTTP 401 con «Falta el token de sesión.» y «Token inválido.». Con la entrada **9** **permite** el acceso (HTTP 200, I1 = 37,5, I2 = 62,5, I3 = 2, I4 = 7) y con la entrada **10** responde HTTP 404 «Proyecto no encontrado.»: otro docente no puede ver los indicadores.

Con la entrada **11** la API responde HTTP 401 «Falta el token de sesión.»; con la entrada **12** responde HTTP 200 con una lista vacía, porque el otro docente no tiene proyectos; y con la entrada **13** responde HTTP 401 y el proyecto **sigue activo** en PostgreSQL.

**Corregido (casos 11, 12 y 13):** el 27/11/2026 estos casos fueron un **error de seguridad**: las rutas de proyectos usaban una función temporal que siempre devolvía el docente 1, así que GET /proyectos sin token devolvía los 5 proyectos, el otro docente recibía esos mismos proyectos y PATCH /proyectos/1/desactivar sin token desactivó el proyecto. La corrección hizo que estas rutas usen la sesión real del docente.

**Capturas de la ejecución:**

Ilustración 38: Ruta privada abierta sin sesión (caso 1)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 39: Sesión mantenida al recargar la página (caso 3)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 40: Respuestas de la API con y sin token (casos 7 a 13)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_seguridad.py`](codigo/test_seguridad.py) (original: `tests/test_seguridad.py`)

## 5. Resultado

**Ejecutada; 3 defecto(s) corregido(s).** 13 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 3 defecto(s) el 27/11/2026 (detalle en Salidas).
