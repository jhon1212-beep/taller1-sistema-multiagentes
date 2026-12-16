# Pruebas de humo — Grupo 12 · Taller Integrador I

**Script:** [`scripts/pruebas_humo.py`](../../../scripts/pruebas_humo.py) · **Flujo de GitHub Actions:** `.github/workflows/humo.yml` (manual, después de cada despliegue).

## 1. Por qué se aplican

Después de compilar, actualizar o desplegar, conviene comprobar en segundos que lo esencial funcione antes de correr las suites largas (E2E, carga). El script no modifica datos: solo consulta.

## 2. Comprobaciones

| ID | Comprobación | Resultado esperado |
| --- | --- | --- |
| H1 | El backend responde `/health` (espera hasta 90 s por el arranque en frío de Render) | `{"status":"ok"}` |
| H2 | El contrato OpenAPI está publicado | HTTP 200 con rutas |
| H3 | El login rechaza credenciales inválidas | HTTP 401 |
| H4 | Las rutas protegidas exigen sesión | HTTP 401 sin token |
| H5 | Inicio de sesión del docente | HTTP 200 con token |
| H6 | La sesión es válida (`/auth/me`) | HTTP 200 |
| H7 | Lista de proyectos del docente | HTTP 200 y una lista |
| H8 | Historial de cortes de un proyecto | HTTP 200 |
| H9 | El frontend carga la aplicación | HTTP 200 con el contenedor `#root` |

H5 a H8 se omiten si no se entregan `HUMO_CORREO` y `HUMO_CLAVE`.

## 3. Ejecución

```powershell
$env:API_URL="https://taller1-backend-wn21.onrender.com"
$env:FRONT_URL="https://taller1-sistema-multiagentes.vercel.app"
$env:HUMO_CORREO="<docente>"; $env:HUMO_CLAVE="<clave>"
python scripts/pruebas_humo.py
```

## 4. Resultado registrado

Ejecución del 15/12/2026 sobre el sistema completo levantado en local (backend FastAPI + PostgreSQL + frontend compilado): **9 PASS, 0 FAIL**. Log: [`../logs/humo_local_2026-12-15.log`](../logs/humo_local_2026-12-15.log).

Para producción, el flujo *Pruebas de humo* de GitHub Actions ejecuta el mismo script contra las URL de Render y Vercel con los secretos `E2E_CORREO` y `E2E_CLAVE`.
