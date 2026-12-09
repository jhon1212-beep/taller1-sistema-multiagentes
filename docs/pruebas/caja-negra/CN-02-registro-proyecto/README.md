# CN-02 — Registro de un proyecto (HU-002)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Registro de un nuevo proyecto académico (HU-002).

**Entorno:** Para registrar un proyecto se tiene un formulario con tres bloques: datos del proyecto, fuentes de evidencia y aplicación a verificar. Todos los campos son obligatorios salvo la carpeta de Google Drive. El formulario valida los datos antes de enviarlos a la API (POST /proyectos), que los guarda en PostgreSQL.

**Condiciones iniciales / casos:**

1.  Se dejaron vacíos todos los campos

2.  Se puso el nombre del proyecto solo con espacios y el resto de campos válidos

3.  Se dejó vacío el campo de integrantes

4.  Se puso el campo de integrantes solo con comas (« , , »)

5.  Se puso una fecha de fin (28/09/2026) anterior a la fecha de inicio (20/11/2026)

6.  Se puso el repositorio de GitHub como «usuario/repositorio», sin la dirección https

7.  Se puso el repositorio de GitHub en formato SSH (git@github.com:…)

8.  Se puso un texto que no es dirección en la base de Notion («base-notion-123»)

9.  Se puso un texto que no es dirección en la carpeta de Drive («carpeta del grupo»)

10. Se puso una URL pública con protocolo ftp

11. Se llenaron todos los campos obligatorios con datos válidos y se dejó vacía la carpeta de Drive

12. Se llenaron todos los campos con datos válidos, incluida la carpeta de Drive

## 2. Datos técnicos

### Parámetros

- Campo Nombre del proyecto

- Campo Curso

- Campos Fecha de inicio y Fecha de fin

- Campo Integrantes del equipo (separados por coma)

- Campos Repositorio de GitHub, Base de tareas de Notion y Carpeta de Google Drive (opcional)

- Campos URL pública de la aplicación y Elemento a verificar (selector CSS)

- Botón Guardar proyecto

### Respuesta de otros módulos

Se llama al módulo de proyectos del backend (POST /proyectos), que guarda el proyecto, sus integrantes y una fila por cada fuente registrada.

### Método de Prueba

Se usó la partición de equivalencia sobre cada campo (vacío, solo espacios, formato inválido y válido) y el análisis de valores límite en las fechas (fin anterior a inicio). Cada caso cambia un solo campo respecto de un registro válido, para atribuir la respuesta a ese campo.

### Módulos

Para esta prueba se usó la pantalla de registro (Formulario.jsx), donde están las validaciones del formulario, el cliente de API del frontend y el módulo de proyectos del backend (rutas, servicio y dominio), con las tablas proyecto, integrante y fuente de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se inició sesión, se pulsó «+ Registrar proyecto», se llenó el formulario según cada caso y se pulsó «Guardar proyecto». Se registró el mensaje, los campos marcados en rojo y si el proyecto apareció en «Mis proyectos».

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

Al terminar se consultó la tabla fuente de PostgreSQL para confirmar qué fuentes quedaron guardadas.

### Dependencias o relación con otros casos de prueba

Requiere el escenario 1: se debe haber iniciado sesión.

Se debe situar en la sección «Mis proyectos» y pulsar «+ Registrar proyecto».

Dependiendo del llenado correcto de los datos, se registrará el proyecto o no. Los proyectos 11 y 12 se usan en los escenarios 3, 4 y 8.

## 3. Salidas

Para el **caso 1**, la aplicación **no permite** guardar, **marca** en rojo los 9 campos obligatorios (todos menos Drive) y **muestra** «El nombre del proyecto es obligatorio. Completa todos los campos obligatorios. Registra al menos un integrante.».

Siguiendo, con la entrada **2** la aplicación **no permite** guardar y **muestra** «El nombre del proyecto es obligatorio.»: un nombre con solo espacios cuenta como vacío. Con las entradas **3 y 4** **muestra** «Registra al menos un integrante.» y con la entrada **5** **muestra** «La fecha de fin debe ser igual o posterior a la fecha de inicio.».

Con las entradas **6, 7, 8, 9 y 10** la aplicación **no permite** guardar, marca solo el campo con el problema y **muestra** «Las referencias de fuentes y la URL pública deben ser direcciones HTTP o HTTPS válidas.».

En la ejecución del 28/11/2026 los casos 1 a 10 dieron exactamente los mismos mensajes que el 27/11/2026.

Para finalizar, con las entradas **11 y 12** la aplicación **permite** guardar y vuelve a «Mis proyectos». El proyecto 11 aparece con las etiquetas GitHub y Notion, y el 12 también con Google Drive. En PostgreSQL se comprobó que el proyecto sin Drive no tiene fila de fuente Drive y que el otro tiene las tres.

**Capturas de la ejecución:**

Ilustración 7: Registro con todos los campos vacíos (caso 1)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 8: Registro con la fecha de fin anterior a la de inicio (caso 5)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 9: Registro con el repositorio de GitHub en formato SSH (caso 7)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 10: Proyectos guardados en «Mis proyectos» (casos 11 y 12)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_proyectos.py`](codigo/test_proyectos.py) (original: `tests/test_proyectos.py`)

## 5. Resultado

**Ejecutada; 0 defecto(s) corregido(s).** 12 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 0 defecto(s) el 27/11/2026 (detalle en Salidas).
