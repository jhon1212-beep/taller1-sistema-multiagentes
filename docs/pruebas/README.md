# Pruebas de software — Grupo 12 · Taller Integrador I

Sistema: *Agentes inteligentes para el seguimiento y supervisión de proyectos de software académicos*.
Cada escenario tiene su carpeta con `README.md` (escenario, datos técnicos, salidas), `codigo/` (código de prueba), `capturas/` y `resultado.md`.

## Resumen consolidado

| Documento de pruebas | Escenarios | Casos | Resultado |
| --- | --- | --- | --- |
| Unitarias (pytest) | 8 | 129 | 129 aprobados, 0 fallos |
| Integración (pytest) | 6 | 74 | 74 aprobados, 0 fallos |
| Integración (Playwright, frontend + API real) | 1 | 11 | 8 aprobados, 3 omitidos (requieren fuentes reales) |
| Caja negra (manual sobre el sistema) | 10 | 100 | 100 ejecutados; 15 defectos detectados y corregidos el 27/11/2026 |
| Funcionalidad (CP-01 a CP-19) | 11 | 19 | 14 aprobados, 5 parciales (pendientes declarados) |
| Plan de pruebas de agentes | 8 | 81 | 80 aprobados, 1 omitido (CP-10 con fuentes reales, sin credenciales) |

Los documentos de funcionalidad y de agentes reutilizan pruebas automatizadas de pytest que también aparecen en unitarias e integración, por eso no se suman en un total único.

### Pruebas agregadas el 14/12/2026 (resultados del 15/12/2026)

| Documento de pruebas | Escenarios | Casos | Resultado |
| --- | --- | --- | --- |
| [Caja blanca](caja-blanca/README.md) (camino básico + cobertura de ramas) | 4 funciones críticas del motor | 29 | 29 aprobados; motor y R5 con 100 % de ramas; backend 88,4 % |
| [Humo](humo/README.md) (`scripts/pruebas_humo.py`) | 1 | 9 | 9 PASS, 0 FAIL |
| [End-to-End](e2e/README.md) (Playwright) | 2 suites | 40 | 37 aprobados, 3 omitidos (fuentes reales), 0 fallos |
| [Casos funcionales en Excel](funcionalidad/Casos_de_Prueba_Funcionales_G12.xlsx) | 11 (FUN-01 a FUN-11) | 57 verificaciones | 52 aprobadas, 4 bloqueadas, 1 no aplica |
| Suite completa del backend (pytest, PostgreSQL 16) | — | 597 | 587 aprobadas, 7 omitidas, 3 hallazgos de seguridad (xfail), 0 fallos ([log](regresion_2026-12-15/log_pytest.txt)) |

Logs de ejecución: [`logs/`](logs/).

## Selección y justificación de las pruebas

| Tipo de prueba | ¿Aplica? | Justificación en este proyecto | Dónde está |
| --- | --- | --- | --- |
| Funcionales | Sí | Cada requisito (HU-001 a HU-009, CP-01 a CP-19) debe producir el resultado esperado | [`funcionalidad/`](funcionalidad/) y su Excel |
| Unitarias | Sí | El motor de indicadores, las reglas, la seudonimización y los adaptadores son funciones que se validan aisladas | [`unitarias/`](unitarias/) y `tests/unit/` |
| Caja negra | Sí | Formularios y controles del docente: login, registro de proyecto, supervisión, alertas, historial, cambio de contraseña | [`caja-negra/`](caja-negra/) |
| Caja blanca | Sí | El motor decide qué es una alerta y cuánto vale un indicador: se recorren sus caminos y su cobertura de ramas | [`caja-blanca/`](caja-blanca/) |
| Carga | Sí | La API atiende al docente y al corte diario; se mide rendimiento y disponibilidad con 50, 100 y 200 usuarios | [`../carga/`](../carga/) |
| Humo | Sí | Después de cada despliegue en Render y Vercel se comprueba en segundos lo esencial | [`humo/`](humo/) |
| Integración | Sí | El sistema comunica agentes, API, PostgreSQL y tres APIs externas (GitHub, Notion, Drive) | [`integracion/`](integracion/) y `tests/integration/` |
| Agentes | Sí | Cinco agentes en LangGraph: se evalúa su objetivo, el uso de sus herramientas, su consistencia y su comportamiento ante fallos | [`agentes/`](agentes/) |
| End-to-End | Sí | El flujo del docente va de la interfaz a los agentes y la base de datos | [`e2e/`](e2e/) |
| Usabilidad | Sí (complementaria) | El usuario final es el docente; se midió con tareas guiadas, SUS y Lighthouse | [`../usabilidad/`](../usabilidad/) |
| Instalación | No | Es una aplicación web; no se instala en la computadora del usuario | — |

## Pruebas unitarias

| ID | Escenario | Casos | Estado | Carpeta |
| --- | --- | --- | --- | --- |
| UNIT-01 | Contrato de autenticación (HU-001) | 10 | 10/10 aprobados | [UNIT-01-autenticacion](unitarias/UNIT-01-autenticacion/) |
| UNIT-02 | Referencias de fuentes y lectura de Notion/Drive de otros equipos | 23 | 23/23 aprobados | [UNIT-02-referencias-fuentes](unitarias/UNIT-02-referencias-fuentes/) |
| UNIT-03 | Indicadores I1–I4 a la fecha de corte (CP-11) | 7 | 7/7 aprobados | [UNIT-03-indicadores-i1-i4](unitarias/UNIT-03-indicadores-i1-i4/) |
| UNIT-04 | Reglas de alerta R1–R4 | 13 | 13/13 aprobados | [UNIT-04-reglas-r1-r4](unitarias/UNIT-04-reglas-r1-r4/) |
| UNIT-05 | Regla R5: coherencia mensaje–archivos del commit | 30 | 30/30 aprobados | [UNIT-05-regla-r5-coherencia](unitarias/UNIT-05-regla-r5-coherencia/) |
| UNIT-06 | Seudonimización antes de Gemini | 6 | 6/6 aprobados | [UNIT-06-seudonimizacion](unitarias/UNIT-06-seudonimizacion/) |
| UNIT-07 | Generadores de explicación: Gemini, plantilla y lote (CP-19) | 22 | 22/22 aprobados | [UNIT-07-generadores-explicacion](unitarias/UNIT-07-generadores-explicacion/) |
| UNIT-08 | Estabilidad: reintentos, límite de tiempo, guardado simultáneo | 18 | 18/18 aprobados | [UNIT-08-estabilidad-agentes](unitarias/UNIT-08-estabilidad-agentes/) |

## Pruebas de integración

| ID | Escenario | Casos | Estado | Carpeta |
| --- | --- | --- | --- | --- |
| INT-01 | Grafo del Supervisor con agentes GitHub, Notion y Drive (CP-10) | 14 | 14/14 aprobados | [INT-01-grafo-supervisor](integracion/INT-01-grafo-supervisor/) |
| INT-02 | Alertas explicables: reglas, seudonimización y explicación | 9 | 9/9 aprobados | [INT-02-alertas-explicables](integracion/INT-02-alertas-explicables/) |
| INT-03 | Casos CP-12 a CP-19 automatizados | 8 | 8/8 aprobados | [INT-03-cp12-cp19](integracion/INT-03-cp12-cp19/) |
| INT-04 | Proyecto sin carpeta de Drive | 5 | 5/5 aprobados | [INT-04-drive-opcional](integracion/INT-04-drive-opcional/) |
| INT-05 | API de supervisión e historial de cortes (PostgreSQL) | 11 | 11/11 aprobados | [INT-05-api-supervision-historial](integracion/INT-05-api-supervision-historial/) |
| INT-06 | API de autenticación y de proyectos | 27 | 27/27 aprobados | [INT-06-api-auth-proyectos](integracion/INT-06-api-auth-proyectos/) |
| INT-07 | Frontend conectado a la API real (CP-API1 a CP-API8) | 11 | 8 pasaron, 3 omitidas | [INT-07-frontend-api-playwright](integracion/INT-07-frontend-api-playwright/) |

## Pruebas de caja negra

| ID | Escenario | Casos | Estado | Carpeta |
| --- | --- | --- | --- | --- |
| CN-01 | Inicio de sesión del docente (HU-001) | 13 | Ejecutada; 0 defecto(s) corregido(s) | [CN-01-login](caja-negra/CN-01-login/) |
| CN-02 | Registro de un proyecto (HU-002) | 12 | Ejecutada; 0 defecto(s) corregido(s) | [CN-02-registro-proyecto](caja-negra/CN-02-registro-proyecto/) |
| CN-03 | Edición, desactivación y listado de proyectos (HU-002) | 10 | Ejecutada; 3 defecto(s) corregido(s); observaciones abiertas | [CN-03-editar-listar-proyectos](caja-negra/CN-03-editar-listar-proyectos/) |
| CN-04 | Detalle del proyecto y evidencias (HU-003 a HU-005) | 10 | Ejecutada; 2 defecto(s) corregido(s) | [CN-04-detalle-evidencias](caja-negra/CN-04-detalle-evidencias/) |
| CN-05 | Supervisión e indicadores I1–I4 en el Dashboard (HU-006) | 10 | Ejecutada; 4 defecto(s) corregido(s); observaciones abiertas | [CN-05-supervision-indicadores](caja-negra/CN-05-supervision-indicadores/) |
| CN-06 | Alertas explicables R1–R5 y su evidencia (HU-007) | 10 | Ejecutada; 1 defecto(s) corregido(s); observaciones abiertas | [CN-06-alertas-r1-r5](caja-negra/CN-06-alertas-r1-r5/) |
| CN-07 | Historial de cortes, comparación y reporte imprimible (HU-009) | 7 | Ejecutada; 1 defecto(s) corregido(s) | [CN-07-historial-reporte](caja-negra/CN-07-historial-reporte/) |
| CN-08 | Validación funcional de la URL pública, CP-17 (HU-008) | 5 | Ejecutada; 1 defecto(s) corregido(s) | [CN-08-validacion-funcional-cp17](caja-negra/CN-08-validacion-funcional-cp17/) |
| CN-09 | Control de acceso y manejo de sesión | 13 | Ejecutada; 3 defecto(s) corregido(s) | [CN-09-control-acceso](caja-negra/CN-09-control-acceso/) |
| CN-10 | Cambio de contraseña del docente | 10 | Ejecutada; 0 defecto(s) corregido(s) | [CN-10-cambio-password](caja-negra/CN-10-cambio-password/) |

## Pruebas de funcionalidad

| ID | Escenario | Casos | Estado | Carpeta |
| --- | --- | --- | --- | --- |
| FUN-01 | Agente GitHub, lectura de actividad (CP-01 y CP-02) | 14 | 13 aprobados, 1 bloqueados de 14 verificaciones | [FUN-01-agente-github](funcionalidad/FUN-01-agente-github/) |
| FUN-02 | Agente Notion, tareas con campos faltantes (CP-03) | 4 | 4 aprobados de 4 verificaciones | [FUN-02-agente-notion](funcionalidad/FUN-02-agente-notion/) |
| FUN-03 | Agente Drive, documentación del proyecto (CP-04) | 4 | 3 aprobados, 1 bloqueados de 4 verificaciones | [FUN-03-agente-drive](funcionalidad/FUN-03-agente-drive/) |
| FUN-04 | Supervisor y consolidación de las tres fuentes (CP-05 y CP-10) | 7 | 6 aprobados, 1 bloqueados de 7 verificaciones | [FUN-04-supervisor-consolidacion](funcionalidad/FUN-04-supervisor-consolidacion/) |
| FUN-05 | Indicadores I1–I4 y avance (CP-06, CP-09 y CP-11) | 4 | 4 aprobados de 4 verificaciones | [FUN-05-indicadores-i1-i4](funcionalidad/FUN-05-indicadores-i1-i4/) |
| FUN-06 | Alertas R1–R4 con su evidencia (CP-07 y CP-12 a CP-15) | 6 | 5 aprobados, 1 bloqueados de 6 verificaciones | [FUN-06-alertas-r1-r4](funcionalidad/FUN-06-alertas-r1-r4/) |
| FUN-07 | Explicaciones con Gemini y privacidad (CP-16 y CP-19) | 2 | 2 aprobados de 2 verificaciones | [FUN-07-explicaciones-gemini-privacidad](funcionalidad/FUN-07-explicaciones-gemini-privacidad/) |
| FUN-08 | Fuente caída (CP-18 y RN-002) | 2 | 2 aprobados de 2 verificaciones | [FUN-08-fuente-caida](funcionalidad/FUN-08-fuente-caida/) |
| FUN-09 | Validación funcional PASS y FAIL (CP-17) | 3 | 3 aprobados de 3 verificaciones | [FUN-09-validacion-pass-fail](funcionalidad/FUN-09-validacion-pass-fail/) |
| FUN-10 | Acceso y aislamiento por docente (CP-08) | 4 | 4 aprobados de 4 verificaciones | [FUN-10-acceso-aislamiento-docentes](funcionalidad/FUN-10-acceso-aislamiento-docentes/) |
| FUN-11 | Pantalla conectada a la API | 6 | 6 aprobados de 6 verificaciones | [FUN-11-pantalla-conectada-api](funcionalidad/FUN-11-pantalla-conectada-api/) |

## Plan de pruebas de agentes

| ID | Escenario | Casos | Estado | Carpeta |
| --- | --- | --- | --- | --- |
| AG-01 | Agente GitHub | 8 | 8 aprobados de 8 casos | [AG-01-agente-github](agentes/AG-01-agente-github/) |
| AG-02 | Agente Notion | 12 | 12 aprobados de 12 casos | [AG-02-agente-notion](agentes/AG-02-agente-notion/) |
| AG-03 | Agente Drive | 9 | 9 aprobados de 9 casos | [AG-03-agente-drive](agentes/AG-03-agente-drive/) |
| AG-04 | Agente Supervisor (grafo LangGraph) | 13 | 12 aprobados, 1 omitido(s) de 13 casos | [AG-04-supervisor-langgraph](agentes/AG-04-supervisor-langgraph/) |
| AG-05 | Motor de indicadores y reglas | 16 | 16 aprobados de 16 casos | [AG-05-motor-indicadores-reglas](agentes/AG-05-motor-indicadores-reglas/) |
| AG-06 | Explicación de alertas y privacidad (Gemini) | 9 | 9 aprobados de 9 casos | [AG-06-explicacion-privacidad-gemini](agentes/AG-06-explicacion-privacidad-gemini/) |
| AG-07 | Estabilidad ante fallos de las fuentes | 7 | 7 aprobados de 7 casos | [AG-07-estabilidad-fallos](agentes/AG-07-estabilidad-fallos/) |
| AG-08 | Validación funcional y consulta de resultados | 7 | 7 aprobados de 7 casos | [AG-08-validacion-consulta-resultados](agentes/AG-08-validacion-consulta-resultados/) |

## Regresión completa

- Informe de funcionalidad (TA-052, 28/11/2026): 377 aprobadas, 22 omitidas, 0 fallidas; Playwright en modo demostración 18 de 18. Son cifras históricas; las vigentes están en [`../cifras_oficiales.md`](../cifras_oficiales.md).
- Plan de agentes (27/11/2026): 256 aprobadas, 22 omitidas, 0 fallidas de 278 en los componentes de agentes.
