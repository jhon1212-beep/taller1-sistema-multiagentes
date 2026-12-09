# AG-08 — Validación funcional y consulta de resultados

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Validación funcional y consulta de resultados**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

| **ID**    | **Caso / condición de entrada**            | **Resultado esperado**                                    | **Prueba (archivo · función)**                                                            | **Estado**     |
|-----------|--------------------------------------------|-----------------------------------------------------------|-------------------------------------------------------------------------------------------|----------------|
| **VA-01** | CP-17: validación funcional PASS y FAIL    | Ambos resultados quedan registrados y se pueden consultar | test_cp12_cp19.py · test_cp17_validacion_funcional_pass_y_fail_registradas_y_consultables | **Aprobado**   |
| **VA-02** | Rutas de supervisión sin token             | Responden 401                                             | test_ta022_supervision_api.py · test_routes_require_token                                 | **Aprobado\*** |
| **VA-03** | Un docente consulta el proyecto de otro    | Responde 404 sin devolver datos                           | test_ta022_supervision_api.py · test_other_teacher_cannot_see_the_project                 | **Aprobado\*** |
| **VA-04** | POST /proyectos/{id}/consolidacion         | Ejecuta el grafo y guarda el corte                        | test_ta022_supervision_api.py · test_consolidation_runs_the_graph_and_saves_the_cut       | **Aprobado\*** |
| **VA-05** | GET indicadores, alertas e historial       | Devuelven I1–I4, alertas con evidencia y todos los cortes | test_ta022_supervision_api.py · test_indicators_alerts_and_history                        | **Aprobado\*** |
| **VA-06** | Cada ruta de consulta                      | Responde en menos de 2 segundos                           | test_ta022_supervision_api.py · test_each_route_answers_in_less_than_two_seconds          | **Aprobado\*** |
| **VA-07** | Dos cortes el mismo día del mismo proyecto | Se guarda un corte por proyecto y día                     | test_ta018_cutoff_history.py · test_one_cutoff_per_project_and_day_is_persisted           | **Aprobado\*** |

Ilustración 16: CP-09: historial y rutas de supervisión contra PostgreSQL (11 pruebas aprobadas)

![CP-09: historial y rutas de supervisión contra PostgreSQL (11 pruebas aprobadas)](capturas/ilustracion-01.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-09_consulta_api.png*

Ilustración 17: Base PostgreSQL migrada con Alembic: 8 tablas más alembic_version

![Base PostgreSQL migrada con Alembic: 8 tablas más alembic_version](capturas/ilustracion-02.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/tablas_postgresql.png*

## 4. Código de prueba

- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)
- [`test_ta018_cutoff_history.py`](codigo/test_ta018_cutoff_history.py) (original: `tests/integration/test_ta018_cutoff_history.py`)
- [`test_ta022_supervision_api.py`](codigo/test_ta022_supervision_api.py) (original: `tests/integration/test_ta022_supervision_api.py`)

## 5. Resultado

**7 aprobados de 7 casos.**
