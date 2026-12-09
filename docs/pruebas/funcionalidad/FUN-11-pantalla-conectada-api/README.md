# FUN-11 — Pantalla conectada a la API

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Sesión de docente contra el backend, proyecto «Seguimiento académico» y proyecto «Proyecto demo Grupo 8»

**Entorno:** El frontend muestra proyectos, resúmenes, commits, tareas, documentos, alertas, historial y validación leídos desde la API

## 2. Datos técnicos

**Módulos:** frontend/src (api.js, paginas), e2e y e2e-api

**Método:** Comparación pantalla, API y origen (TA-039) y pruebas de Playwright contra el backend

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                      | **Resultado esperado**                        | **Resultado obtenido**                                  | **Estado**   |
|----------|----------------------------------------------|-----------------------------------------------|---------------------------------------------------------|--------------|
| TA-039   | Resumen y listas del proyecto 1              | Pantalla, API y origen coinciden              | Commits 20/20/20, tareas 20/20/20 y documentos 10/10/10 | **Aprobado** |
| CP-API1  | Inicio de sesión y lista de proyectos reales | Se listan los proyectos del docente           | Aprobado en Playwright (2,3 s)                          | **Aprobado** |
| CP-API2  | Ejecutar la supervisión                      | Guarda el corte y muestra I1–I4               | Aprobado en Playwright (2,5 s)                          | **Aprobado** |
| CP-API3  | Abrir el detalle de cada alerta              | Regla, explicación y evidencia                | Aprobado en Playwright (2,0 s)                          | **Aprobado** |
| CP-API4  | Historial e impresión                        | Compara cortes y ofrece el reporte imprimible | Aprobado en Playwright (1,9 s)                          | **Aprobado** |
| CP-API5  | Validación web                               | Muestra y vuelve a ejecutar CP-17             | Aprobado en Playwright (1,9 s)                          | **Aprobado** |

![Resumen del proyecto desde la API: 20 commits, 8 de 20 tareas terminadas y 10 documentos.](capturas/figura-01.png)

**Figura 29.** Resumen del proyecto desde la API: 20 commits, 8 de 20 tareas terminadas y 10 documentos.

*Fuente: docs/sprint2/evidencias/semana10/TA-039_04_detalle_resumen_desde_la_api.png*

![Pestaña GitHub con los commits leídos desde la API.](capturas/figura-02.png)

**Figura 30.** Pestaña GitHub con los commits leídos desde la API.

*Fuente: docs/sprint2/evidencias/semana10/TA-039_05_commits_github.png*

![Playwright contra el backend: 5 de 5 pruebas aprobadas.](capturas/figura-03.png)

**Figura 31.** Playwright contra el backend: 5 de 5 pruebas aprobadas.

*Fuente: docs/sprint2/evidencias/semana11_castro/consola_playwright_api.png*

## 4. Código de prueba

- [`conectado.spec.js`](codigo/conectado.spec.js) (original: `frontend/e2e-api/conectado.spec.js`)
- [`playwright.api.config.js`](codigo/playwright.api.config.js) (original: `frontend/playwright.api.config.js`)

## 5. Resultado

**6 aprobados de 6 verificaciones.**
