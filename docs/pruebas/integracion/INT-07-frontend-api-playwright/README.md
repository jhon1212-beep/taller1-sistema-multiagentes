# INT-07 — Frontend conectado a la API real (CP-API1 a CP-API8)

**Tipo:** Pruebas de integración · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Frontend conectado a la API real (CP-API1 a CP-API8): cómo se ve la aplicación con el backend y PostgreSQL.

**Entorno:** Se levantó el backend con PostgreSQL y las fuentes del dataset de prueba (SUPERVISION_SOURCES=dataset, explicaciones con plantilla y validación con el navegador local) y el frontend compilado apuntando a esa API. En la base se registró un docente de prueba (docente.integracion@upao.edu.pe) con el «Proyecto demo CP6 TA-022», cuyas tres fuentes usan la referencia dataset:1. Playwright abre la aplicación, inicia sesión y recorre las pantallas igual que un usuario.

**Condiciones iniciales / casos:**

1.  CP-API1: iniciar sesión y ver «Mis proyectos»

2.  CP-API2: ejecutar la supervisión con los cortes del 06/10/2026 y del 12/10/2026 y ver los indicadores

3.  CP-API3: abrir el detalle de una alerta R1

4.  CP-API4: abrir el historial de cortes y la vista de impresión del reporte

5.  CP-API5: abrir la validación web y ejecutarla (CP-17)

6.  CP-API6: registrar un proyecto sin carpeta de Drive y abrirlo

7.  CP-API7: abrir un commit, una tarea y un documento en su servicio original

8.  CP-API8: abrir una alerta R5 y su commit

## 2. Datos técnicos

### Parámetros

- Correo y contraseña del docente de prueba

- Proyecto demo CP6 TA-022

- Fechas de corte 06/10/2026 y 12/10/2026

- URL pública registrada del proyecto (https://demo.test) y elemento h1

- Proyectos nuevos con y sin carpeta de Drive

### Respuesta de otros módulos

Se comunican el frontend (React y Vite), la API (autenticación, proyectos, evidencias, supervisión y validación), el grafo del Supervisor, el Agente de Validación con Playwright y PostgreSQL.

### Método de Prueba

Prueba de extremo a extremo: se usa la aplicación completa a través del navegador y se comprueba que lo que se ve en pantalla venga de la API y de PostgreSQL.

### Módulos

Frontend (pantallas de inicio de sesión, Mis proyectos, Dashboard, detalle de alerta, historial, validación web y registro de proyecto) y backend completo con PostgreSQL. Archivo: frontend/e2e-api/conectado.spec.js con la configuración playwright.api.config.js.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema en un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo: Python 3.13.18, pytest 9.1.1, FastAPI 0.141.1, SQLAlchemy 2.1.1, LangGraph 1.2.22, PostgreSQL 16.15, Node 22.23.4 y Playwright 1.63.0, sobre la rama main del repositorio actualizada al 27/11/2026.

Para las pruebas con base de datos se creó una base local de pruebas y se aplicaron las migraciones (alembic upgrade head); la variable DATABASE_URL apuntó a esa base, por lo que ninguna prueba quedó omitida por falta de PostgreSQL.

Para el escenario 7 se levantó el backend en http://localhost:8000 y el frontend compilado en http://localhost:4174, con el navegador Google Chrome for Testing 153.0.8010.12 de Playwright en modo sin ventana (1280 píxeles de ancho).

No se usaron servicios de pago ni credenciales reales de GitHub, Notion, Google Drive o Gemini.

### Procedimientos o herramientas necesarios

Se creó una base de PostgreSQL nueva y se aplicaron las migraciones. Se cargó el docente y el proyecto de prueba con scripts/seed_supervision_demo.py y se agregaron los integrantes del dataset.

Se levantó el backend en el puerto 8000 con SUPERVISION_SOURCES=dataset, SUPERVISION_EXPLAINER=template, E2E_EJECUTOR=local, JWT_SECRET y CORS_ORIGINS.

En la carpeta frontend se ejecutó «npx playwright test -c playwright.api.config.js --reporter=list» con E2E_CORREO, E2E_CLAVE y E2E_PROYECTO del docente de prueba. La configuración compila el frontend apuntando a la API y lo sirve en el puerto 4174. Las capturas de la aplicación son las que guarda cada prueba.

### Dependencias o relación con otros casos de prueba

Depende de todos los escenarios anteriores, porque usa la aplicación completa.

Complementa el Documento de Pruebas de Caja Negra, que recorre las mismas pantallas con más entradas manuales.

## 3. Salidas

Con la entrada **CP-API1** la aplicación muestra «Conectado al servidor» y lista el proyecto del docente. Con la entrada **CP-API2** el corte se guarda en PostgreSQL y el Dashboard **muestra** I1 40 %, I2 60 %, I3 4 e I4 0, las 3 fuentes disponibles, 6 alertas (4 de R1 y 2 de R2) y la traza de los 5 agentes.

Con la entrada **CP-API3** el detalle muestra la regla R1, la explicación de origen plantilla, la tarea de origen y el aviso de que la alerta no asigna notas. Con la entrada **CP-API4** el historial compara los dos cortes y el botón «Imprimir reporte» está habilitado.

Con la entrada **CP-API5** la validación se ejecutó con el navegador real y quedó registrada como **FAIL** en 0,5 s, con su captura del fallo. El resultado es correcto para este entorno: la URL registrada (https://demo.test) es un dominio de prueba que no existe, por lo que la página no puede abrirse. La prueba exige que se registre un resultado PASS o FAIL, y así ocurrió.

Con la entrada **CP-API6** el proyecto muestra Drive como «No configurada (opcional)» y 2 fuentes previstas. Con las entradas **CP-API7 y CP-API8** los enlaces llevan a la dirección correcta de GitHub, Notion y Drive, y la alerta R5 muestra el motivo y el aviso de que no prueba que el estudiante haya mentido. En estas dos pruebas las listas de commits, tareas y documentos y la alerta R5 **se simulan** en el navegador, porque los identificadores del dataset no existen en esos servicios.

Resultado: **8 casos pasaron** y **3 se omitieron**. Los omitidos son las versiones de CP-API2 a CP-API4 para un proyecto con fuentes reales, que solo se ejecutan con E2E_DATOS=real.

Observaciones encontradas al preparar la prueba (se dejan anotadas): 1) el script auxiliar seed_supervision_demo.py crea el docente, el proyecto y sus fuentes, pero **no crea integrantes**; con ese proyecto la ruta GET /proyectos respondió **error 500** (la respuesta exige al menos un integrante), y los 8 casos fallaron en el inicio («Mis proyectos» no cargaba). Se agregaron a la base los 4 integrantes del dataset y se volvió a ejecutar. El formulario de la aplicación sí exige integrantes, así que el error solo aparece con datos cargados por ese script. 2) El backend necesita JWT_SECRET y que CORS_ORIGINS incluya la dirección del frontend; sin ellos el inicio de sesión no funciona. 3) En el equipo de pruebas, la validación local (CP-API5) respondió primero con error 502 porque el navegador que usa el Agente de Validación no estaba instalado en la versión que pide su Playwright; se dejó disponible el navegador y CP-API5 se volvió a ejecutar. Esto es del entorno de pruebas, no del código.

**Capturas de la ejecución:**

Ilustración 13: Prueba CP-API2 en Playwright

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 14: Ejecución de las pruebas del frontend conectado a la API

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 15: Mis proyectos después de iniciar sesión (CP-API1)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 16: Dashboard con indicadores, fuentes, alertas y traza de agentes (CP-API2)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 17: Detalle de una alerta R1 con su evidencia (CP-API3)

![captura 5](capturas/captura-05.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 18: Historial y comparación entre cortes (CP-API4)

![captura 6](capturas/captura-06.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 19: Validación web registrada como FAIL (CP-API5)

![captura 7](capturas/captura-07.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 20: Proyecto sin carpeta de Drive (CP-API6)

![captura 8](capturas/captura-08.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 21: Enlace para abrir un documento en Google Drive (CP-API7)

![captura 9](capturas/captura-09.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

Ilustración 22: Detalle de una alerta R5 con su commit (CP-API8)

![captura 10](capturas/captura-10.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 01/12/2026)

## 4. Código de prueba

- [`conectado.spec.js`](codigo/conectado.spec.js) (original: `frontend/e2e-api/conectado.spec.js`)
- [`playwright.api.config.js`](codigo/playwright.api.config.js) (original: `frontend/playwright.api.config.js`)

## 5. Resultado

**8 pasaron, 3 omitidas.** 11 casos de Playwright: 8 pasaron y 3 se omitieron (solo para proyecto con fuentes reales, E2E_DATOS=real).
