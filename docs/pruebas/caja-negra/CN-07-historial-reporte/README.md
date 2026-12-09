# CN-07 — Historial de cortes, comparación y reporte imprimible (HU-009)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Consulta del historial de cortes, comparación entre cortes y reporte imprimible (HU-009).

**Entorno:** La pantalla Historial lista los cortes guardados del proyecto con I1–I4, las alertas por regla y el resultado de la validación CP-17. Permite comparar dos cortes e imprimir el reporte, que el navegador puede guardar como PDF.

**Condiciones iniciales / casos:**

1.  Se abrió el historial de un proyecto sin cortes

2.  Se abrió el historial del proyecto demo 2, que tiene 2 cortes

3.  Se comparó el corte del 05/10/2026 (anterior) con el del 12/10/2026 (posterior)

4.  Se comparó el corte del 12/10/2026 consigo mismo

5.  Se abrió la vista de impresión del reporte

6.  Se abrió el historial del proyecto demo 1, que tiene un solo corte

7.  Se compararon los valores de la pantalla con los guardados en PostgreSQL

## 2. Datos técnicos

### Parámetros

- Selector Proyecto

- Selectores Corte anterior y Corte posterior

- Botón Imprimir reporte

### Respuesta de otros módulos

Se llama al módulo de supervisión del backend (GET /proyectos/{id}/historial), que lee las tablas indicador y alerta de PostgreSQL.

### Método de Prueba

Se usó la partición de equivalencia por cantidad de cortes (0, 1 y varios) y la comparación de los resultados de la pantalla con los datos guardados en la base (integridad de los datos).

### Módulos

Para esta prueba se usó la pantalla Historial (Historial.jsx), su hoja de estilos de impresión, el módulo de supervisión del backend (consulta de historial) y las tablas indicador y alerta de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se abrió «Historial», se eligió cada proyecto y se usaron los selectores de comparación. La vista de impresión se abrió con el medio de impresión de Chrome y se generó el PDF. Luego se consultaron las tablas indicador y alerta con psql.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere el escenario 5: los cortes del proyecto demo 2 se crearon ahí.

## 3. Salidas

Para el **caso 1**, la aplicación **muestra** «Todavía no hay cortes guardados…» y el botón «Imprimir reporte» queda **deshabilitado**.

Con la entrada **2** **muestra** los 2 cortes (05/10/2026 y 12/10/2026) con sus indicadores y alertas por regla: 4 alertas (R1: 2, R2: 2) y 7 alertas (R1: 2, R2: 3, R3: 1, R4: 1). Con la entrada **3** **muestra** el cambio de cada indicador: I1, I2 e I3 «sin cambio», I4 de 0 a 7 (+7) y alertas de 4 a 7 (+3). Con la entrada **4** todos los indicadores salen «sin cambio».

En la ejecución del 27/11/2026 este proyecto tenía 3 cortes porque se había aceptado el corte futuro del 31/12/2026 (error del escenario 5, caso 6). Al corregirse ese error, el 28/11/2026 la comparación se hizo con un corte válido del 05/10/2026.

Con la entrada **5** la vista de impresión oculta el menú y agrega la línea «Reporte emitido el 28/11/2026, 1:46:53 a. m. (hora de Lima)». Desde esa vista Chrome generó el PDF del reporte sin errores.

Con la entrada **6** **muestra** el único corte (12/10/2026: I1 = 40 %, I2 = 60 %, I3 = 4, I4 = 0, 6 alertas) y el contador dice «1 corte». **Corregido:** el 27/11/2026 decía «1 cortes»; se corrigió el 27/11/2026.

Para finalizar, con la entrada **7** los valores coinciden con PostgreSQL: para el corte del 12/10/2026 del proyecto demo 2, I1 = 37,50, I2 = 62,50, I3 = 2, I4 = 7 y 7 alertas (R1: 2, R2: 3, R3: 1, R4: 1), igual que en pantalla (CP-18).

**Capturas de la ejecución:**

Ilustración 30: Historial con 2 cortes y su comparación (casos 2 y 3)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 31: Historial con un solo corte (caso 6)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 32: Vista de impresión del reporte (caso 5)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 33: Valores del historial consultados en PostgreSQL (caso 7)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_ta018_cutoff_history.py`](codigo/test_ta018_cutoff_history.py) (original: `tests/integration/test_ta018_cutoff_history.py`)

## 5. Resultado

**Ejecutada; 1 defecto(s) corregido(s).** 7 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 1 defecto(s) el 27/11/2026 (detalle en Salidas).
