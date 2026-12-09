# FUN-04 — Supervisor y consolidación de las tres fuentes (CP-05 y CP-10)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Proyectos 1 y 2, fecha de corte y referencias a GitHub, Notion y Drive

**Entorno:** El Supervisor invoca a los tres agentes, aplica el corte y devuelve un solo consolidado sin duplicados

## 2. Datos técnicos

**Módulos:** supervision/grafo (supervisor.py, construir_grafo.py, estado.py)

**Método:** Tabla de decisión: fuentes disponibles o caídas, corte válido o inválido, evidencia repetida

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                              | **Resultado esperado**                                                                               | **Resultado obtenido**                                                                                                                    | **Estado**    |
|----------|------------------------------------------------------|------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------------------|---------------|
| CP-05    | Dos equipos, una semana                              | Un resumen con las tres fuentes sin mezclar equipos                                                  | Las tres fuentes aparecen y los equipos no se mezclan                                                                                     | **Aprobado**  |
| CP-05    | Sincronizar dos veces                                | No se duplica la evidencia                                                                           | No hay duplicados                                                                                                                         | **Aprobado**  |
| CP-05    | API consolidada por equipo y semana                  | Una respuesta por equipo y semana                                                                    | No existe esa API; se verifica el consolidado del grafo                                                                                   | **Bloqueado** |
| CP-10    | Invocar los tres agentes                             | Un consolidado correcto                                                                              | Un solo consolidado con las tres fuentes                                                                                                  | **Aprobado**  |
| CP-10    | Evidencia posterior al corte                         | Se descarta y se cuenta                                                                              | Se descarta y queda contada                                                                                                               | **Aprobado**  |
| CP-10    | Fuente caída, corte inválido o referencia incompleta | La fuente se marca y las demás continúan; el corte inválido se detiene antes de llamar a las fuentes | Se comporta como se esperaba en las tres situaciones                                                                                      | **Aprobado**  |
| CP-10    | Fuentes reales (GitHub, Notion y Drive)              | Consolidado correcto con datos reales                                                                | Una ejecución real (TA-030): 50 evidencias (20 + 20 + 10) en 17 655 ms, con alertas R1 (15), R2 (5) y R4 (1) y 21 explicaciones de Gemini | **Aprobado**  |

![Resultado de pytest para CP-10 (14 aprobadas; la prueba con fuentes reales se omite sin variables en .env).](capturas/figura-01.png)

**Figura 11.** Resultado de pytest para CP-10 (14 aprobadas; la prueba con fuentes reales se omite sin variables en .env).

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-10_supervisor.png*

![Traza del Supervisor en LangSmith: nodos supervisor, dispatch, github_agent, notion_agent, drive_agent y consolidate.](capturas/figura-02.png)

**Figura 12.** Traza del Supervisor en LangSmith: nodos supervisor, dispatch, github_agent, notion_agent, drive_agent y consolidate.

*Fuente: docs/sprint1/evidencias/TA-015_traza_nodos.png*

## 4. Código de prueba

- [`test_supervisor_graph.py`](codigo/test_supervisor_graph.py) (original: `tests/integration/test_supervisor_graph.py`)
- [`test_ta037_cp10_real_sources.py`](codigo/test_ta037_cp10_real_sources.py) (original: `tests/integration/test_ta037_cp10_real_sources.py`)
- [`test_cp01_cp08.py`](codigo/test_cp01_cp08.py) (original: `tests/integration/test_cp01_cp08.py`)

## 5. Resultado

**6 aprobados, 1 bloqueados de 7 verificaciones.**
