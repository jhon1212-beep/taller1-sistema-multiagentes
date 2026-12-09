# CN-04 — Detalle del proyecto y evidencias (HU-003 a HU-005)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Consulta del detalle de un proyecto y de sus evidencias de GitHub, Notion y Google Drive (HU-003, HU-004, HU-005).

**Entorno:** La pantalla de detalle tiene las pestañas Resumen, GitHub, Notion, Google Drive y Validación web. Las pestañas GitHub y Google Drive muestran las evidencias guardadas en PostgreSQL; la pestaña Notion consulta la API de Notion en el momento (o el dataset de demostración si la referencia es «dataset:N»). En este entorno no se configuraron tokens de GitHub, Notion ni Google Drive, para observar cómo responde la aplicación cuando una fuente no está disponible (RN-002).

**Condiciones iniciales / casos:**

1.  Se abrió el Resumen de un proyecto registrado sin carpeta de Drive

2.  Se abrió la pestaña GitHub de un proyecto que todavía no se sincronizó

3.  Se abrió la pestaña Notion sin token de Notion configurado en el servidor

4.  Se abrió la pestaña Google Drive de un proyecto sin carpeta de Drive

5.  Se abrió la pestaña Google Drive de un proyecto con carpeta registrada y sin sincronizar

6.  Se abrió la pestaña GitHub del proyecto demo después de ejecutar la supervisión (escenario 5)

7.  Se abrió la pestaña Notion del proyecto demo

8.  Se abrió la pestaña Google Drive del proyecto demo después de la supervisión

9.  Se abrió el Resumen del proyecto demo después de la supervisión

10. Se abrió la pestaña Validación web de un proyecto desactivado

## 2. Datos técnicos

### Parámetros

- Pestañas Resumen, GitHub, Notion, Google Drive y Validación web

- Proyecto elegido en «Mis proyectos» (botón Ver proyecto)

### Respuesta de otros módulos

Se llama al módulo de evidencias del backend (rutas de commits, tareas y documentos del proyecto) y, en la pestaña Notion, al adaptador de Notion.

### Método de Prueba

Se usó la partición de equivalencia por estado de la fuente: no registrada, registrada sin sincronizar, sin credenciales y con evidencias guardadas. En cada estado se revisó que la aplicación informe la situación sin mostrar datos inventados.

### Módulos

Para esta prueba se usó la pantalla de detalle (Detalle.jsx), el módulo de evidencias del backend (rutas de commits, tareas y documentos), el adaptador de Notion y las tablas evidencia y fuente de PostgreSQL.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se pulsó «Ver proyecto» en cada proyecto y luego cada pestaña, esperando 4 segundos a que cargara. Se registró lo que mostró cada pestaña.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere los escenarios 1, 2 y 3.

Los casos 6 a 9 requieren que antes se haya ejecutado la supervisión del proyecto demo (escenario 5).

## 3. Salidas

Para el **caso 1**, el Resumen **muestra** «Drive: No configurada (opcional)» y «Fuentes previstas: 2». Con la entrada **2** **muestra** «0 commits» y «La fuente todavía no se ha sincronizado con éxito; se muestra lo último guardado.», sin inventar datos.

Con la entrada **3** **muestra** «Integración fallida: Notion» y «El servidor no tiene un token de Notion configurado. No se cargaron tareas.». **Corregido:** el 27/11/2026 el texto decía «Notion rechazó las credenciales.», que no era la causa real; se corrigió el 27/11/2026.

Con la entrada **4** **muestra** «No configurada. El proyecto no registró esta fuente. Es opcional: puedes agregarla editando el proyecto.» y con la entrada **5** **muestra** «0 documentos» y que la fuente aún no se sincronizó.

Con las entradas **6 y 8** **muestra** las evidencias guardadas por la supervisión: 20 commits con autor, fecha, mensaje y SHA corto, y 10 documentos con nombre, último editor, fecha y tipo. La columna de enlace aparece con «—» porque las evidencias del dataset de demostración no tienen dirección web.

Con la entrada **7** la pestaña Notion del proyecto demo **muestra** 20 tareas («Terminadas: 8 · En curso: 6 · Sin empezar: 6 · Sin responsable: 1») y con la entrada **9** el Resumen **muestra** «Commits guardados: 20», «Tareas terminadas: 8 / 20», «Documentos guardados: 10» y «Fuentes previstas: 3». **Corregido:** el 27/11/2026 estas dos pantallas mostraban «Integración fallida: Notion» y «Tareas terminadas: —», porque la pestaña Notion no usaba el dataset; la corrección hizo que use el dataset cuando la referencia es «dataset:N».

Para finalizar, con la entrada **10** el botón «Ejecutar validación» aparece **deshabilitado** porque el proyecto está desactivado.

**Capturas de la ejecución:**

Ilustración 16: Pestaña Notion sin token configurado (caso 3)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 17: Pestaña Google Drive de un proyecto sin Drive (caso 4)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 18: Commits guardados del proyecto demo (caso 6)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 19: Tareas de Notion del proyecto demo (caso 7)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 20: Validación web de un proyecto desactivado (caso 10)

![captura 5](capturas/captura-05.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_rutas_evidencias.py`](codigo/test_rutas_evidencias.py) (original: `tests/test_rutas_evidencias.py`)

## 5. Resultado

**Ejecutada; 2 defecto(s) corregido(s).** 10 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 2 defecto(s) el 27/11/2026 (detalle en Salidas).
