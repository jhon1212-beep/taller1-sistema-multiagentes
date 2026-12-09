# CN-01 — Inicio de sesión del docente (HU-001)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Inicio de sesión del docente en el sistema de seguimiento de proyectos académicos (HU-001).

**Entorno:** Para el inicio de sesión se tiene una pantalla con los campos de correo y contraseña del docente. El frontend envía los datos a la API (POST /auth/login), que compara la contraseña cifrada con bcrypt en PostgreSQL y, si es correcta, devuelve un token de sesión. Antes de la prueba se registró en la base un docente de prueba con el correo docente.prueba@upao.edu.pe y la contraseña Prueba-2026.

**Condiciones iniciales / casos:**

1.  Se dejó vacío el campo de correo y el campo de contraseña

2.  Se puso un correo registrado y se dejó vacía la contraseña

3.  Se dejó vacío el correo y se puso la contraseña correcta

4.  Se puso un correo sin @ ni dominio («docenteprueba») y la contraseña correcta

5.  Se puso un correo con formato válido que no está registrado (no.registrado@upao.edu.pe)

6.  Se puso el correo registrado y una contraseña incorrecta (Clave-Mala-1)

7.  Se puso el correo registrado y la contraseña correcta con la primera letra en minúscula (prueba-2026)

8.  Se puso un texto de inyección SQL en el correo (' OR '1'='1) y una contraseña cualquiera

9.  Se puso el correo registrado con espacios al inicio y al final y la contraseña correcta

10. Se puso el correo registrado en MAYÚSCULAS y la contraseña correcta

11. Se puso el correo registrado y la contraseña correcta

12. Se escribió la contraseña y se pulsó el botón del ojo dos veces (mostrar y ocultar)

13. Se escribió en el campo de contraseña con Bloq Mayús activado

## 2. Datos técnicos

### Parámetros

- Campo Correo del docente

- Campo Contraseña

- Botón Ingresar

### Respuesta de otros módulos

Se llama al módulo de autenticación del backend (POST /auth/login) y, si las credenciales son correctas, al módulo de proyectos para cargar «Mis proyectos».

### Método de Prueba

Se usó la partición de equivalencia: campos vacíos, correo con formato inválido, credenciales que no corresponden a ningún docente y credenciales válidas. Además se probaron entradas límite (espacios, mayúsculas, inyección SQL) para ver la respuesta de la aplicación en cada situación.

### Módulos

Para esta prueba se usó la pantalla de inicio de sesión del frontend (Login.jsx) con su cliente de API (api.js), el módulo de autenticación del backend (rutas y servicio de autenticación, con bcrypt y token JWT) y la tabla docente de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió la aplicación en http://localhost:5173/#login. En cada caso se escribió el correo y la contraseña, se pulsó «Ingresar» y se registró el mensaje o la pantalla que mostró la aplicación.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Debe existir un docente registrado en la base de datos.

El frontend debe mostrar «Conectado al servidor», es decir, el backend debe estar en ejecución.

Este escenario es requisito de todos los demás, porque todas las pantallas exigen una sesión iniciada.

## 3. Salidas

Para los **3 primeros casos**, la aplicación **no permite** el ingreso y **muestra** el mensaje «Completa el correo y la contraseña para continuar.».

Siguiendo, con las entradas **4, 5, 6, 7 y 8**, la aplicación **no permite** el ingreso y **muestra** el mensaje «Correo o contraseña incorrectos.». El mensaje es el mismo en los cinco casos, así que no revela si el correo existe. La inyección SQL no provocó ningún error del servidor.

Para finalizar, con las entradas **9, 10 y 11** la aplicación **permite** el ingreso y abre «Mis proyectos» con la cuenta docente.prueba@upao.edu.pe. El correo se acepta aunque tenga espacios alrededor o esté en mayúsculas.

Con la entrada **12** el botón del ojo **muestra** la contraseña (el campo cambia a texto) y al pulsarlo otra vez la **oculta**. Con la entrada **13** **muestra** el aviso «Bloq Mayús está activado.». Estos dos casos son nuevos: el ojo y el aviso se agregaron el 27/11/2026 porque la contraseña distingue mayúsculas y minúsculas (caso 7) y no había forma de ver lo que se escribía.

**Capturas de la ejecución:**

Ilustración 1: Inicio de sesión con los campos vacíos (caso 1)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 2: Inicio de sesión con un correo sin formato de email (caso 4)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 3: Inicio de sesión con una contraseña incorrecta (caso 6)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 4: Ingreso correcto a «Mis proyectos» (caso 11)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 5: Contraseña visible con el botón del ojo (caso 12)

![captura 5](capturas/captura-05.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 6: Aviso de Bloq Mayús activado (caso 13)

![captura 6](capturas/captura-06.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_autenticacion_real.py`](codigo/test_autenticacion_real.py) (original: `tests/test_autenticacion_real.py`)

## 5. Resultado

**Ejecutada; 0 defecto(s) corregido(s).** 13 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 0 defecto(s) el 27/11/2026 (detalle en Salidas).
