# Plan de pruebas funcionales por caso de uso

`Plan_de_Pruebas_Funcionales_G12.xlsx` presenta las pruebas funcionales con la
estructura de plantilla pedida en el curso. Complementa `../Prueba-Funcional-G12.xlsx`,
que agrupa los resultados por CP-01 a CP-19. Este plan, en cambio, describe cada
caso de uso paso a paso, como lo ejecutaría un tester en la aplicación.

| Hoja | Contenido |
|---|---|
| Matriz de Pruebas | 60 casos en 12 grupos, con área, estado (PENDIENTE, PASE u OBSERVADO), severidad de 1 a 4 y comentarios |
| Resumen | Casos, pendientes, PASE y OBSERVADO por grupo; con fórmulas sobre la matriz |
| Verificación | Cómo se verificó cada caso (E = ejecutado) y el conteo total |
| 1. … a 12. … | Una hoja por grupo. Cada caso tiene número, área, nombre, rol, cuenta, pasos (datos, resultado esperado y resultado de la prueba), problemas y comentarios |

## Resultado de la ejecución del 18/12/2026

**60 de 60 casos en PASE, ningún OBSERVADO.**

| Grupo | Casos |
|---|---|
| 1. Autenticación | 7 |
| 2. Cuenta del docente | 6 |
| 3. Mis proyectos | 7 |
| 4. Registro de proyectos | 11 |
| 5. Fuentes de evidencia | 5 |
| 6. Integrantes | 4 |
| 7. Supervisión e indicadores | 6 |
| 8. Alertas y su evidencia | 6 |
| 9. Historial y reporte | 2 |
| 10. Validación web | 2 |
| 11. Aislamiento entre docentes | 2 |
| 12. Teléfono y navegación | 2 |

- Los indicadores y las alertas se comparan con el oráculo del dataset TA-017
  (`docs/pruebas/oraculo/`), con fecha de corte 12/10/2026:
  - proyecto 1: I1 40 %, I2 60 %, I3 4, I4 0, con 6 alertas;
  - proyecto 2: I1 37,5 %, I2 62,5 %, I3 2, I4 7, con 7 alertas, incluidas R3 y R4.
- El caso 6.4 lee los pull requests reales del repositorio del equipo en GitHub.
- La columna «Resultado de la prueba» copia lo que mostró la aplicación en esa
  ejecución. Cada caso tiene su captura en `capturas/<caso>.jpg` y el detalle completo
  en `resultados.json`.

## Entorno

| Elemento | Detalle |
|---|---|
| Rama | `main` del 17/12/2026 |
| Base de datos | PostgreSQL 16 local con migraciones 0001–0005 y el dataset sintético TA-017 (`SUPERVISION_SOURCES=dataset`) |
| Explicaciones | Plantilla (`SUPERVISION_EXPLAINER=template`) |
| Validación CP-17 | Ejecutor local (`E2E_EJECUTOR=local`) |
| Frontend | Compilado con `VITE_API_URL` apuntando a la API local |
| Cuentas | Dos docentes de prueba solo locales, creados con `backend/scripts/crear_docente.py` |
| Proyectos de apoyo | Los proyectos que crea la ejecución quedan desactivados al terminar |

## Cómo repetir la ejecución

1. Levantar el backend contra PostgreSQL y el frontend con `vite preview` en el puerto
   4174 (ver el manual de despliegue).
2. Desde `frontend/`, ejecutar:

   ```bash
   PLAN_CORREO_A=<docente con los proyectos del dataset> PLAN_CLAVE_A=<su clave> \
   PLAN_CORREO_B=<segundo docente, sin proyectos> PLAN_CLAVE_B=<su clave> \
   node ../docs/pruebas/funcionalidad/plan_pruebas/ejecutar_casos.mjs ../docs/pruebas/funcionalidad/plan_pruebas
   ```

3. Regenerar el Excel con la plantilla del curso:

   ```bash
   python armar_excel.py <plantilla.xlsx> resultados.json Plan_de_Pruebas_Funcionales_G12.xlsx <commit>
   ```

Si un caso falla, queda en OBSERVADO y su paso muestra «No conforme» con lo que
apareció en pantalla.
