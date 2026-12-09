# CN-08 — Validación funcional de la URL pública, CP-17 (HU-008)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Validación funcional de la URL pública del proyecto, caso CP-17 (HU-008).

**Entorno:** En la pestaña «Validación web» del detalle se pulsa «Ejecutar validación». El Agente de Validación abre la URL pública registrada en un navegador y comprueba que el elemento indicado (selector CSS) esté visible. En producción lo hace un workflow de GitHub Actions; en este entorno se usó el ejecutor local del sistema (E2E_EJECUTOR=local), que corre el mismo script e2e/validar-url.mjs con Chrome. Como URL pública se usó el propio frontend (http://localhost:5173).

**Condiciones iniciales / casos:**

1.  Se abrió la pestaña de un proyecto sin validaciones previas

2.  Se validó una URL que responde y en la que el elemento «h1» existe

3.  Se validó una URL que responde y en la que el elemento «#no-existe» no existe

4.  Se validó una URL que no responde (http://localhost:5999, puerto sin servicio)

5.  Se volvió a ejecutar la validación sobre un proyecto que ya tenía un resultado

## 2. Datos técnicos

### Parámetros

- URL pública y elemento a verificar registrados en el proyecto

- Botón Ejecutar validación

### Respuesta de otros módulos

Se llama al módulo de validación del backend (POST /validaciones), que ejecuta el script de Playwright y guarda el resultado en la tabla validacion de PostgreSQL.

### Método de Prueba

Se usó la partición de equivalencia sobre la URL y el elemento: URL disponible con elemento presente, URL disponible con elemento ausente y URL no disponible.

### Módulos

Para esta prueba se usó la pestaña de validación del detalle (Detalle.jsx), el módulo de validación del backend (servicio, rutas y ejecutor local), el script e2e/validar-url.mjs con Playwright y la tabla validacion de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se registró en cada proyecto la URL y el elemento del caso, se abrió la pestaña «Validación web», se pulsó «Ejecutar validación» y se tomó una captura durante la ejecución y otra con el resultado.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere los escenarios 1 y 2, y el proyecto demo registrado para el escenario 5.

El proyecto debe estar activo; si está desactivado el botón no se habilita (escenario 4, caso 10).

## 3. Salidas

Para el **caso 1**, la aplicación **muestra** «Todavía no hay validaciones de este proyecto.». Mientras corre una validación, el botón cambia a «En ejecución…» y **muestra** la etiqueta «En ejecución».

Con la entrada **2** el resultado es **PASS** en 1,0 s y queda en la tabla de resultados: «Total registrado: 1 PASS · 0 FAIL». Con la entrada **3** el resultado es **FAIL** en 10,9 s, con el enlace «Ver captura del fallo».

Con la entrada **4** el resultado es **FAIL** en 0,7 s, con su captura.

Para finalizar, con la entrada **5** se agrega una fila nueva y el total pasa a «2 PASS · 0 FAIL»: el resultado anterior se conserva.

La columna «Ejecución de Actions» muestra «Local» y la duración usa coma decimal. **Corregido:** el 27/11/2026 esa columna mostraba números negativos (por ejemplo, -1795831037), aparecía el aviso «El workflow de GitHub Actions está verificando la URL», que no correspondía al modo local, y la duración usaba punto decimal («0.8 s»). Se corrigió el 27/11/2026.

**Capturas de la ejecución:**

Ilustración 34: Validación en ejecución (caso 2)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 35: Resultado PASS con el elemento presente (caso 2)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 36: Resultado FAIL con el elemento ausente (caso 3)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 37: Resultado FAIL con una URL que no responde (caso 4)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`validar-url.mjs`](codigo/validar-url.mjs) (original: `e2e/validar-url.mjs`)
- [`test_validacion_postgres.py`](codigo/test_validacion_postgres.py) (original: `tests/test_validacion_postgres.py`)

## 5. Resultado

**Ejecutada; 1 defecto(s) corregido(s).** 5 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 1 defecto(s) el 27/11/2026 (detalle en Salidas).
