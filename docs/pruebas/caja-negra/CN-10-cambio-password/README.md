# CN-10 — Cambio de contraseña del docente

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Cambio de contraseña del docente desde la aplicación (escenario nuevo, agregado el 27/11/2026).

**Entorno:** Desde el menú lateral, el botón «Cambiar contraseña» abre la pantalla «Cuenta docente» con tres campos: contraseña actual, contraseña nueva y su repetición, cada uno con el botón del ojo. El formulario valida los datos y luego los envía a la API (POST /auth/password), que comprueba la contraseña actual con bcrypt y guarda la nueva cifrada. La nueva contraseña debe tener al menos 8 caracteres. Para no alterar la cuenta usada en los demás escenarios, esta prueba se hizo con el segundo docente de prueba (otro.docente@upao.edu.pe).

**Condiciones iniciales / casos:**

1.  Se pulsó «Cambiar contraseña» en el menú

2.  Se pulsó «Cambiar contraseña» con los tres campos vacíos

3.  Se puso la contraseña actual correcta y una nueva de 6 caracteres (Corta1)

4.  Se puso la contraseña actual correcta y una repetición distinta de la nueva

5.  Se puso como nueva la misma contraseña actual

6.  Se puso una contraseña actual incorrecta y una nueva válida

7.  Se puso la contraseña actual correcta y una nueva válida repetida igual

8.  Se cerró sesión y se intentó ingresar con la contraseña anterior

9.  Se ingresó con la contraseña nueva

10. Se cambió la contraseña nueva por la original

## 2. Datos técnicos

### Parámetros

- Botón Cambiar contraseña del menú

- Campos Contraseña actual, Contraseña nueva y Repite la contraseña nueva

- Botón Cambiar contraseña del formulario

- Pantalla de inicio de sesión

### Respuesta de otros módulos

Se llama al módulo de autenticación del backend (POST /auth/password y POST /auth/login) y a la tabla docente de PostgreSQL.

### Método de Prueba

Se usó la partición de equivalencia sobre los tres campos (vacíos, longitud menor al mínimo, repetición distinta, nueva igual a la actual, actual incorrecta y datos válidos) y la prueba de transición de estados de la cuenta: se verificó con el inicio de sesión que la contraseña anterior deja de funcionar y la nueva funciona.

### Módulos

Para esta prueba se usó la pantalla de cuenta (Cuenta.jsx) con el campo de contraseña con ojo (CampoClave en UI.jsx), el cliente de API del frontend, el módulo de autenticación del backend (dominio, servicio y rutas, con bcrypt) y la tabla docente de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se inició sesión con otro.docente@upao.edu.pe, se pulsó «Cambiar contraseña» en el menú, se llenó el formulario según cada caso y se pulsó «Cambiar contraseña». Para los casos 8 y 9 se cerró sesión y se probó el ingreso con cada contraseña.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere el escenario 1: el docente debe existir y haber iniciado sesión.

El caso 10 deja la cuenta con su contraseña original.

## 3. Salidas

Para el **caso 1**, la aplicación **muestra** la pantalla «Cambiar contraseña» con la cuenta otro.docente@upao.edu.pe y el aviso de que la contraseña distingue mayúsculas y minúsculas.

Siguiendo, con las entradas **2 a 5** la aplicación **no permite** el cambio y **muestra**, en orden: «Completa los tres campos.», «La contraseña nueva debe tener al menos 8 caracteres.», «La contraseña nueva y su repetición no coinciden.» y «La contraseña nueva debe ser distinta de la actual.».

Con la entrada **6** la API rechaza el cambio y la aplicación **muestra** «La contraseña actual no es correcta.». Con la entrada **7** **permite** el cambio y **muestra** «Contraseña actualizada. Úsala la próxima vez que inicies sesión.».

Con la entrada **8** **no permite** el ingreso y **muestra** «Correo o contraseña incorrectos.»: la contraseña anterior ya no sirve. Con la entrada **9** **permite** el ingreso y abre «Mis proyectos».

Para finalizar, con la entrada **10** **permite** el cambio y **muestra** «Contraseña actualizada…»; la cuenta quedó con su contraseña original para los demás escenarios. No se encontraron errores en este escenario.

**Capturas de la ejecución:**

Ilustración 41: Pantalla «Cambiar contraseña» (caso 1)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 42: Contraseña nueva demasiado corta (caso 3)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 43: Contraseña actual incorrecta (caso 6)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 44: Contraseña cambiada correctamente (caso 7)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 45: Ingreso rechazado con la contraseña anterior (caso 8)

![captura 5](capturas/captura-05.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_cambio_password.py`](codigo/test_cambio_password.py) (original: `tests/test_cambio_password.py`)

## 5. Resultado

**Ejecutada; 0 defecto(s) corregido(s).** 10 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 0 defecto(s) el 27/11/2026 (detalle en Salidas).
