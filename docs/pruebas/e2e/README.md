# Pruebas End-to-End (E2E) — Grupo 12 · Taller Integrador I

**Herramienta:** Playwright (Chromium) · **Fecha de ejecución registrada:** 15/12/2026 (igual resultado que la del 14/12/2026).

## 1. Por qué se aplican

El valor del sistema está en un flujo completo: el docente inicia sesión, registra un proyecto, ejecuta un corte, revisa las alertas con su evidencia y compara cortes en el historial. Las pruebas E2E recorren ese flujo desde la interfaz hasta la API, los agentes y PostgreSQL.

## 2. Suites

| Suite | Código | Qué cubre | Entorno |
| --- | --- | --- | --- |
| Interfaz y accesibilidad | `frontend/e2e/*.spec.js` | Inicio de sesión (CP-L1 a CP-L8), indicadores y ayudas (CP-D1 a CP-D4), alertas (CP-A1 a CP-A3), confirmación al desactivar, diseño responsive (RESP-1 a RESP-4) y accesibilidad WCAG A/AA con axe | Frontend compilado en modo demostración |
| Sistema conectado | `frontend/e2e-api/conectado.spec.js` | CP-API1 a CP-API13: login real, ejecución de la supervisión y guardado del corte, detalle de alertas, historial y reporte, validación CP-17, proyecto sin Drive, enlaces a los originales, R5, verificación de fuentes, avance y verificación por integrante, accesibilidad con datos del servidor | Frontend + backend FastAPI + PostgreSQL + agentes con el dataset TA-017 |
| Validación de la aplicación del equipo (CP-17) | `e2e/validar-url.mjs`, `.github/workflows/e2e.yml` | Abre la URL pública del proyecto y comprueba que el elemento configurado sea visible | GitHub Actions |
| Producción | `.github/workflows/e2e-produccion.yml` | La suite «sistema conectado» con `E2E_DATOS=real` contra la aplicación desplegada | GitHub Actions |

## 3. Resultados registrados

| Suite | Resultado | Log |
| --- | --- | --- |
| Interfaz y accesibilidad | 24 aprobadas, 0 fallos | [`../logs/playwright_demo_2026-12-15.log`](../logs/playwright_demo_2026-12-15.log) |
| Sistema conectado | 13 aprobadas, 3 omitidas, 0 fallos | [`../logs/playwright_api_2026-12-15.log`](../logs/playwright_api_2026-12-15.log) |

Las 3 omitidas son las variantes «fuentes reales» de CP-API2 a CP-API4: solo corren con `E2E_DATOS=real` contra producción, con los tokens de GitHub y Notion.

En la ejecución local, CP-API5 registró la validación CP-17 como FAIL porque la red del entorno de prueba no permite salir a la URL configurada (`net::ERR_TUNNEL_CONNECTION_FAILED`); la prueba verifica que el resultado se guarde y se muestre, y aprobó.

## 4. Cómo reproducir

```powershell
cd frontend
npm ci
npx playwright test                                   # interfaz y accesibilidad
# Sistema conectado: backend en http://localhost:8000 con SUPERVISION_SOURCES=dataset
$env:E2E_CORREO="<docente>"; $env:E2E_CLAVE="<clave>"
npx playwright test -c playwright.api.config.js
```
