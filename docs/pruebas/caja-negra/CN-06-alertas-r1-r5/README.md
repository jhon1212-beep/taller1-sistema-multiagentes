# CN-06 — Alertas explicables R1–R5 y su evidencia (HU-007)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Consulta de las alertas explicables R1–R5 y de su evidencia de origen (HU-007).

**Entorno:** Debajo de los indicadores, el Dashboard lista las alertas del corte con botones de filtro por regla. Cada alerta tiene el botón «Ver detalle y evidencia», que abre su explicación, el origen de la explicación (Gemini o plantilla) y la evidencia que la disparó. En este entorno no se configuró la clave de Gemini, así que las explicaciones salen de la plantilla.

**Condiciones iniciales / casos:**

1.  Se abrió la lista de alertas del proyecto demo 2, corte 12/10/2026, con el filtro «Todas»

2.  Se pulsó el filtro R1

3.  Se pulsó el filtro R2

4.  Se pulsó el filtro R3

5.  Se pulsó el filtro R4

6.  Se pulsó el filtro R5

7.  Se abrió el detalle de una alerta R1

8.  Se abrió el detalle de la alerta R3

9.  Se abrió el detalle de la alerta R4

10. Se pulsó «Marcar revisada» en el detalle

## 2. Datos técnicos

### Parámetros

- Botones de filtro Todas, R1, R2, R3, R4 y R5

- Botón Ver detalle y evidencia de cada alerta

- Botones Marcar revisada y Volver al Dashboard

### Respuesta de otros módulos

Se llama al módulo de supervisión del backend (GET /proyectos/{id}/alertas) para el corte elegido.

### Método de Prueba

Se usó la partición de equivalencia por regla (R1 a R5, incluida una regla sin alertas) y se compararon las alertas y sus evidencias con la hoja de alertas esperadas del dataset TA-017.

### Módulos

Para esta prueba se usó la lista de alertas (ListaAlertas.jsx), la pantalla de detalle de alerta (Alerta.jsx), el motor de reglas y la plantilla de explicaciones del módulo de supervisión, y la tabla alerta de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se eligió el proyecto demo 2 y el corte 12/10/2026 en «Ver corte». Se pulsó cada filtro y luego «Ver detalle y evidencia» en una alerta de cada regla, y se anotó lo que mostró la aplicación.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere el escenario 5: debe existir el corte del 12/10/2026 del proyecto demo 2.

Se debe estar en el Dashboard con ese corte elegido.

## 3. Salidas

Para el **caso 1**, la aplicación **muestra** 7 alertas y los filtros «Todas (7), R1 (2), R2 (3), R3 (1), R4 (1), R5 (0)». La ejecución del 28/11/2026 dio las mismas 7 alertas que la del 27/11/2026. Las alertas y sus evidencias coinciden con la hoja «Alertas esperadas» de TA-017 para el proyecto 2: R1 en las tareas 4 y 7, R2 en las tareas 4, 5 y 6, R3 en el commit 31f68ef y R4 en el documento 6.

Siguiendo, con las entradas **2 a 5** **muestra** solo las alertas de la regla elegida, en la cantidad indicada en el filtro. Con la entrada **6** **muestra** «No hay alertas con este filtro.».

Con las entradas **7, 8 y 9** **muestra** la regla, la fuente, «Explicación: plantilla», el texto «La alerta describe una situación del proyecto a partir de la evidencia; no asigna notas ni juzga a ningún estudiante.» y los datos de la evidencia con su identificador (tarea-p2-04, commit 31f68ef y archivo-p2-06).

El texto de la plantilla aparece con tildes («fecha límite anterior al corte», «7 días previos al corte»). **Corregido:** el 27/11/2026 aparecía sin tildes («fecha limite», «dias»); se corrigió el 27/11/2026.

Para finalizar, con la entrada **10** **muestra** «Marcada como revisada en esta sesión.». La marca no se guarda en el servidor, así que se pierde al cerrar sesión (observación).

**Capturas de la ejecución:**

Ilustración 26: Lista de alertas del corte 12/10/2026 con el filtro «Todas» (caso 1)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 27: Alertas filtradas por la regla R1 (caso 2)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 28: Detalle de una alerta R1 con su evidencia (caso 7)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 29: Alerta R4 marcada como revisada (caso 10)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_explainable_alerts.py`](codigo/test_explainable_alerts.py) (original: `tests/integration/test_explainable_alerts.py`)

## 5. Resultado

**Ejecutada; 1 defecto(s) corregido(s); observaciones abiertas.** 10 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 1 defecto(s) el 27/11/2026 y quedan observaciones abiertas (detalle en Salidas).
