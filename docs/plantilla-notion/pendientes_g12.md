# Pendientes del Backlog G12 en Notion

Estado al 02/12/2026. Fuente: Backlog del G12 en la página del docente (referencia) y Backlog Demo del equipo (base que lee la aplicación). Las correcciones de esta lista se hacen a mano en Notion; nada de esto se cambió en la página del docente.

## 1. Tareas sin Status

El sistema las cuenta como tareas sin estado y bajan I1 e I2. Si ya están hechas, deben pasar a «Terminado».

| ID | Tarea | Responsable |
|---|---|---|
| AR-03 | Cliente de API con datos falsos | Mondragón |
| AR-05 | Contrato del módulo validacion | Castro |
| TA-043 | Pantallas Mis proyectos y registro de proyecto | Mondragón |
| TA-047 | Workflow E2E con parámetros | Castro |
| TA-050 | Observación de usabilidad en el piloto | Mondragón |
| TA-051 | Tabulación de resultados del piloto | Castro |
| TA-052 | Regresión final y escaneo de secretos | Castro |

## 2. Tareas en «Sin Empezar»

Si ya se hicieron, pasarlas a «Terminado». Si no, ponerles su Fecha Fin real para que el sistema pueda avisar si se vencen.

| ID | Tarea | Responsable |
|---|---|---|
| DO-005 | Documentación técnica del sistema multiagente | Reyes |
| DO-006 | Guía de uso para el docente | Mondragón |
| TA-031 | Ajustes de usabilidad previos al piloto | Mondragón |
| TA-032 | Ejecutar la prueba piloto con el docente Walter Cueva | Castro |

Observación: DO-004 «Informe del piloto» figura como Terminado, pero TA-032 «Ejecutar la prueba piloto» sigue en Sin Empezar. Hay que revisar cuál de los dos estados es el correcto.

## 3. Tareas sin Fecha Inicio ni Fecha Fin

Sin Fecha Fin el sistema no puede calcular si una tarea está vencida (I3 y R1). La última columna es solo una referencia para ubicar la fecha: es la fecha del último commit cuyo mensaje menciona el código de la tarea. **No confirma que la tarea se haya terminado ese día**; la fecha que se registre debe verificarla el responsable.

| ID | Tarea | Status | Responsable | Último commit que menciona el código |
|---|---|---|---|---|
| AR-01 | Contrato del módulo evidencias | Terminado | Chávez | 2026-10-06 |
| AR-02 | Contrato del módulo supervision | Terminado | Reyes | 2026-10-13 |
| AR-03 | Cliente de API con datos falsos | (vacío) | Mondragón | sin commits que lo mencionen |
| AR-04 | Contrato del módulo autenticacion | Terminado | Castro | 2026-10-13 |
| AR-05 | Contrato del módulo validacion | (vacío) | Castro | 2026-10-20 |
| AR-06 | Diseño del estado del grafo | Terminado | Reyes | 2026-10-13 |
| DO-004 | Informe del piloto | Terminado | Chávez | 2026-11-17 |
| DO-005 | Documentación técnica del sistema multiagente | Sin Empezar | Reyes | 2026-11-16 |
| DO-006 | Guía de uso para el docente | Sin Empezar | Mondragón | 2026-11-17 |
| DO-007 | Documentación técnica de integraciones y despliegue | Terminado | Chávez | 2026-11-17 |
| EN-UI-001 | Definir sistema visual y hoja de estilos base | Terminado | Mondragón | sin commits que lo mencionen |
| HU-007 | Recibir alertas explicables R1–R4 | Terminado | Mondragón | 2026-11-03 |
| HU-008 | Consultar validación funcional (CP-17) | Terminado | Castro | 2026-11-03 |
| HU-009 | Consultar historial y reporte imprimible | Terminado | Mondragón | 2026-11-10 |
| RN-003 | Trazabilidad de resultados | Terminado | Castro | sin commits que lo mencionen |
| TA-024 | Revisión de consistencia UI (Sprint 2) | Terminado | Mondragón | 2026-11-10 |
| TA-025 | Despliegue gratuito en Vercel, Render y Neon | Terminado | Chávez | 2026-11-16 |
| TA-026 | Corrección de defectos críticos del núcleo | Terminado | Reyes | sin commits que lo mencionen |
| TA-027 | Pruebas de integración del Sprint 2 (CP-09 a CP-19) | Terminado | Castro | 2026-11-10 |
| TA-028 | Protocolo de la prueba piloto | Terminado | Castro | 2026-11-10 |
| TA-029 | Registrar los 2 proyectos piloto y verificar sus fuentes | Terminado | Chávez | 2026-11-16 |
| TA-030 | Ajustes de estabilidad con datos reales | Terminado | Reyes | 2026-11-17 |
| TA-031 | Ajustes de usabilidad previos al piloto | Sin Empezar | Mondragón | 2026-11-17 |
| TA-032 | Ejecutar la prueba piloto con el docente Walter Cueva | Sin Empezar | Castro | 2026-11-17 |
| TA-033 | Workflow de corte diario (corte.yml) | Terminado | Chávez | 2026-11-03 |
| TA-034 | Corrección de defectos del módulo evidencias | Terminado | Chávez | 2026-11-17 |
| TA-035 | Integración continua (ci.yml) | Terminado | Castro | 2026-10-06 |
| TA-036 | Conectar los adaptadores reales al Supervisor | Terminado | Chávez | 2026-11-03 |
| TA-037 | Pruebas del Supervisor con fuentes reales (CP-10) | Terminado | Reyes | sin commits que lo mencionen |
| TA-038 | Rutas del módulo evidencias | Terminado | Chávez | 2026-10-27 |
| TA-039 | Conectar inicio de sesión, proyectos y evidencias a la API real | Terminado | Mondragón | 2026-11-03 |
| TA-040 | Conectar dashboard, alertas e historial a la API real | Terminado | Mondragón | 2026-11-10 |
| TA-041 | Componentes base | Terminado | Mondragón | sin commits que lo mencionen |
| TA-042 | Pantalla de inicio de sesión | Terminado | Mondragón | sin commits que lo mencionen |
| TA-043 | Pantallas Mis proyectos y registro de proyecto | (vacío) | Mondragón | sin commits que lo mencionen |
| TA-044 | Vista de validación funcional | Terminado | Mondragón | 2026-11-10 |
| TA-045 | Ajustes de contrato para el frontend | Terminado | Reyes | sin commits que lo mencionen |
| TA-046 | Agrupar llamadas a Gemini por proyecto | Terminado | Reyes | sin commits que lo mencionen |
| TA-047 | Workflow E2E con parámetros | (vacío) | Castro | 2026-10-27 |
| TA-048 | Repositorio de validaciones | Terminado | Castro | 2026-11-03 |
| TA-049 | Automatización de CP-12 a CP-19 | Terminado | Castro | 2026-11-03 |
| TA-050 | Observación de usabilidad en el piloto | (vacío) | Mondragón | 2026-11-17 |
| TA-051 | Tabulación de resultados del piloto | (vacío) | Castro | 2026-11-17 |
| TA-052 | Regresión final y escaneo de secretos | (vacío) | Castro | 2026-11-17 |

Total: 44 tareas.

## 4. Responsables en la Backlog Demo

- La columna «Responsable» (tipo Persona) solo tiene asignado a Reyes, porque es el único integrante que es miembro del espacio de Notion donde está la Backlog Demo. Para asignar a Chávez, Mondragón y Castro hay que invitarlos a ese espacio y luego elegirlos en la columna.
- Mientras tanto, la columna «Responsable (texto)» conserva el apellido de cada responsable y el sistema la usa como respaldo cuando la columna de tipo Persona está vacía.
- RN-001 tiene dos responsables en la base del docente (Reyes y Castro); la columna de texto admite uno solo y quedó «Castro». La columna de tipo Persona tiene a Reyes.
- RN-003 estaba con «Reyes» en la Backlog Demo y se corrigió a «Castro», como figura en la base del docente.

## 5. Otras diferencias que se igualaron a la base del docente

- Status: las 81 tareas estaban en «Pendiente»; ahora tienen el estado de la base del docente (70 Terminado, 4 Sin Empezar, 7 vacías).
- Fecha Inicio y Fecha Fin: eran selecciones de texto con la semana planificada. Se agregaron columnas de tipo Fecha con las fechas reales de la base del docente (37 tareas). Las columnas anteriores se conservan como «Fecha inicio (texto)» y «Fecha fin (texto)».
- SP: 13 tareas tenían otro valor (SP-001, SP-002, TA-002, RN-001, TA-003, TA-004, TA-012, TA-005, TA-006, TA-015, TA-033, RN-003 y TA-032); se dejó el valor de la base del docente. Total: 76,25 SP.
