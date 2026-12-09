# AG-04 — Agente Supervisor (grafo LangGraph)

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Agente Supervisor (grafo LangGraph)**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

Flujo bajo prueba: START → supervisor → \[github_agent \| notion_agent \| drive_agent\] → consolidate → evaluate → explain → END.

| **ID**    | **Caso / condición de entrada**               | **Resultado esperado**                                                       | **Prueba (archivo · función)**                                                                 | **Estado**   |
|-----------|-----------------------------------------------|------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------|--------------|
| **SU-01** | Construcción del grafo                        | Sigue el patrón supervisor jerárquico                                        | test_supervisor_graph.py · test_graph_follows_supervisor_pattern                               | **Aprobado** |
| **SU-02** | CP-10: corte con las tres fuentes disponibles | Invoca a los tres agentes y devuelve un solo consolidado en «ok»             | test_supervisor_graph.py · test_cp10_invokes_three_agents_and_returns_one_consolidated_ok      | **Aprobado** |
| **SU-03** | Evidencia posterior a la fecha de corte       | Se descarta y se cuenta como «fuera de corte»                                | test_supervisor_graph.py · test_cutoff_discards_later_evidence_and_counts_it                   | **Aprobado** |
| **SU-04** | Una fuente falla                              | Queda marcada y las otras continúan                                          | test_supervisor_graph.py · test_failed_source_is_marked_and_others_continue                    | **Aprobado** |
| **SU-05** | Fuente sin adaptador o sin referencia         | Falla sin ser llamada                                                        | test_supervisor_graph.py · test_source_without_adapter_or_reference_fails_without_being_called | **Aprobado** |
| **SU-06** | Fuente obligatoria sin referencia             | Sigue fallando aunque sea la única ausente                                   | test_supervisor_graph.py · test_required_source_without_reference_still_fails                  | **Aprobado** |
| **SU-07** | Evidencias repetidas o de otro proyecto       | La consolidación elimina duplicados y ajenas                                 | test_supervisor_graph.py · test_consolidate_removes_duplicates_and_other_projects              | **Aprobado** |
| **SU-08** | Fecha de corte inválida                       | Se detiene antes de llamar a las fuentes                                     | test_supervisor_graph.py · test_invalid_cutoff_stops_before_calling_sources                    | **Aprobado** |
| **SU-09** | Dos proyectos en el mismo corte               | No se mezclan las evidencias de otro proyecto                                | test_grafo_supervision.py · test_grafo_no_mezcla_evidencias_de_otro_proyecto                   | **Aprobado** |
| **SU-10** | Referencias de fuente incompletas             | El grafo las rechaza                                                         | test_grafo_supervision.py · test_grafo_rechaza_referencias_incompletas                         | **Aprobado** |
| **SU-11** | Fecha de corte sin zona horaria               | Se rechaza                                                                   | test_supervisor_unit.py · test_parse_cutoff_rejects_missing_timezone_or_invalid_format         | **Aprobado** |
| **SU-12** | CP-10 con el dataset de demostración          | Las tres fuentes en «ok», con indicadores I1–I4 y explicación en cada alerta | test_ta037_cp10_real_sources.py · test_cp10_check_with_demo_dataset                            | **Aprobado** |
| **SU-13** | CP-10 con GitHub, Notion y Drive reales       | Mismo resultado que SU-12 y traza completa en LangSmith                      | test_ta037_cp10_real_sources.py · test_cp10_with_real_sources                                  | **Omitido**  |

SU-13 se omite cuando faltan las credenciales del archivo .env. Para ejecutarlo hay que completar GITHUB_TOKEN, CP10_GITHUB_REPO, NOTION_TOKEN, NOTION_DATABASE_ID, GOOGLE_SERVICE_ACCOUNT_JSON y GOOGLE_DRIVE_FOLDER_ID.

Ilustración 4: Ejecución de CP-10 (Supervisor): grafo, consolidación y CP-10 con dataset

![Ejecución de CP-10 (Supervisor): grafo, consolidación y CP-10 con dataset](capturas/ilustracion-01.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-10_supervisor.png*

Ilustración 5: Traza del Agente Supervisor en LangSmith: supervisor, dispatch, tres agentes y consolidate

![Traza del Agente Supervisor en LangSmith: supervisor, dispatch, tres agentes y consolidate](capturas/ilustracion-02.png)

*Fuente: docs/sprint1/evidencias/TA-015_traza_nodos.png*

Ilustración 6: Fallo simulado de Notion: la fuente queda en error y GitHub y Drive siguen en «ok»

![Fallo simulado de Notion: la fuente queda en error y GitHub y Drive siguen en «ok»](capturas/ilustracion-03.png)

*Fuente: docs/sprint1/evidencias/TA-015_fallo.png*

*Fuente: ejecución propia del equipo*

![captura](capturas/ilustracion-04.png)

## 4. Código de prueba

- [`test_grafo_supervision.py`](codigo/test_grafo_supervision.py) (original: `tests/integration/test_grafo_supervision.py`)
- [`test_supervisor_graph.py`](codigo/test_supervisor_graph.py) (original: `tests/integration/test_supervisor_graph.py`)
- [`test_supervisor_unit.py`](codigo/test_supervisor_unit.py) (original: `tests/unit/test_supervisor_unit.py`)
- [`test_ta037_cp10_real_sources.py`](codigo/test_ta037_cp10_real_sources.py) (original: `tests/integration/test_ta037_cp10_real_sources.py`)

## 5. Resultado

**12 aprobados, 1 omitido(s) de 13 casos.**
