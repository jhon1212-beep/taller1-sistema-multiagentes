# CN-05 — Supervisión e indicadores I1–I4 en el Dashboard (HU-006)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Ejecución de la supervisión y consulta de los indicadores I1–I4 en el Dashboard (HU-006).

**Entorno:** En el Dashboard se elige el proyecto y la fecha de corte y se pulsa «Ejecutar supervisión». El Agente Supervisor (LangGraph) llama en paralelo a los agentes de GitHub, Notion y Drive, consolida las evidencias, calcula I1–I4 y las alertas, y guarda el corte en PostgreSQL. Para tener datos conocidos, el servidor se ejecutó con las fuentes del dataset de demostración TA-017 (variable SUPERVISION_SOURCES=dataset) y se registraron dos proyectos demo por la API con las referencias «dataset:1» y «dataset:2», como lo hace el script del repositorio seed_supervision_demo.py. El formulario de la web no acepta esas referencias porque no son direcciones.

**Condiciones iniciales / casos:**

1.  Se abrió el Dashboard de un proyecto sin cortes guardados

2.  Se dejó vacía la fecha de corte

3.  Se ejecutó la supervisión del proyecto demo 1 con la fecha de corte de TA-017 (12/10/2026)

4.  Se ejecutó la supervisión del proyecto demo 2 con un corte previo (05/10/2026)

5.  Se ejecutó la supervisión del proyecto demo 2 con la fecha de corte de TA-017 (12/10/2026)

6.  Se escribió una fecha de corte futura (31/12/2026) y se ejecutó la supervisión

7.  Se escribió una fecha de corte anterior al inicio del proyecto (01/09/2026) y se ejecutó la supervisión

8.  Se repitió la supervisión del proyecto demo 2 con la misma fecha (12/10/2026)

9.  Se ejecutó la supervisión de un proyecto con direcciones reales mientras el servidor estaba en modo dataset (fuentes no disponibles)

10. Se eligió un proyecto desactivado

## 2. Datos técnicos

### Parámetros

- Selector Proyecto

- Campo Fecha de corte

- Botón Ejecutar supervisión

- Selector Ver corte

### Respuesta de otros módulos

Se llama al módulo de supervisión del backend (POST /proyectos/{id}/consolidacion), que ejecuta el grafo de agentes, el motor de indicadores y la plantilla de explicaciones.

### Método de Prueba

Se usó la partición de equivalencia sobre la fecha de corte (vacía, válida, futura, anterior al proyecto y repetida) y el análisis de valores límite (hoy e inicio del proyecto) y sobre el estado del proyecto y de sus fuentes. Los valores se compararon con la hoja de valores esperados del dataset TA-017.

### Módulos

Para esta prueba se usó el Dashboard (DashboardApi.jsx), el módulo de supervisión del backend (grafo del Agente Supervisor, agentes de fuente, motor de indicadores y reglas, plantilla de explicaciones), las fuentes del dataset de demostración y las tablas indicador y alerta de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se eligió cada proyecto en el selector, se escribió la fecha de corte y se pulsó «Ejecutar supervisión», esperando 6 segundos al resultado. Los valores de la pantalla se compararon con la hoja «Indicadores esperados» de docs/sprint1/evidencias/TA-017_dataset.xlsx.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere el escenario 1 y los proyectos demo registrados por la API.

Los cortes guardados en este escenario se usan en los escenarios 4, 6 y 7.

## 3. Salidas

Para el **caso 1**, la aplicación **muestra** «Este proyecto todavía no tiene cortes guardados…» y las fuentes como «Sin sincronizar». Con la entrada **2** el botón «Ejecutar supervisión» queda **deshabilitado**.

Con la entrada **3** **muestra** I1 = 40 %, I2 = 60 %, I3 = 4 e I4 = 0, con «3 de 3 disponibles» y 20 commits leídos. Con la entrada **4** (corte 05/10/2026) **muestra** I1 = 37,5 %, I2 = 62,5 %, I3 = 2 e I4 = 0, y con la entrada **5** (corte 12/10/2026) I1 = 37,5 %, I2 = 62,5 %, I3 = 2 e I4 = 7. Los valores de los casos 3 y 5 coinciden con la hoja de valores esperados TA-017_dataset.xlsx.

**Corregido (I2):** el 27/11/2026 la hoja TA-017_dataset.xlsx decía I2 = 30 % y 25 %, porque contaba solo las tareas «Sin empezar», mientras que el sistema aplica la definición del Product Backlog («Sin empezar» más «En curso»: 12 de 20 y 5 de 8 tareas). El 27/11/2026 se corrigió la hoja a 60 % y 62,5 %; el sistema no cambió.

Con la entrada **6** la aplicación **no permite** el corte y **muestra** «No se pudo ejecutar la supervisión: La fecha de corte no puede ser posterior a hoy.». **Corregido:** el 27/11/2026 este caso fue un **error**: al escribir la fecha a mano se guardó un corte del 31/12/2026 con I3 = 5 e I4 = 87. La corrección agregó la comprobación en el backend (HTTP 422).

Con la entrada **7** **no permite** el corte y **muestra** «No se pudo ejecutar la supervisión: La fecha de corte es anterior al inicio del proyecto (21/09/2026).». **Corregido:** el 27/11/2026 la aplicación guardaba ese corte sin avisar (observación); se corrigió el 27/11/2026. Con la entrada **8** **muestra** los mismos valores y no duplica el corte: en PostgreSQL el proyecto demo 2 tiene solo los cortes del 05/10/2026 y del 12/10/2026.

Con la entrada **9** **muestra** «Alguna fuente falló en la última lectura…», «Estado de las fuentes · 0 de 2 disponibles», con GitHub y Notion en «Integración fallida» y el detalle «Referencia de demostración no válida: …», y Drive «No configurada». I1, I2 e I4 aparecen como «—» e I3 como 0. **Corregido:** el 27/11/2026 el detalle mostraba al docente el texto técnico «ValueError: …»; desde la corrección se muestra solo el mensaje. **Se mantiene como observación** que I3 aparezca como 0 cuando Notion no se pudo leer, en lugar de «—».

Para finalizar, con la entrada **10** el botón queda **deshabilitado** y la aplicación **muestra** «Este proyecto está desactivado: se pueden consultar sus cortes, pero no ejecutar nuevos.».

**Capturas de la ejecución:**

Ilustración 21: Indicadores del proyecto demo 1 con corte al 12/10/2026 (caso 3)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 22: Indicadores del proyecto demo 2 con corte al 12/10/2026 (caso 5)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 23: Corte futuro rechazado (caso 6)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 24: Corte anterior al inicio del proyecto rechazado (caso 7)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 25: Supervisión con las fuentes no disponibles (caso 9)

![captura 5](capturas/captura-05.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_ta022_supervision_api.py`](codigo/test_ta022_supervision_api.py) (original: `tests/integration/test_ta022_supervision_api.py`)

## 5. Resultado

**Ejecutada; 4 defecto(s) corregido(s); observaciones abiertas.** 10 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 4 defecto(s) el 27/11/2026 y quedan observaciones abiertas (detalle en Salidas).
