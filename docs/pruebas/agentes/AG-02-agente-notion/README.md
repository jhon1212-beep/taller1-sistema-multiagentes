# AG-02 — Agente Notion

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Agente Notion**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

| **ID**    | **Caso / condición de entrada**                 | **Resultado esperado**                           | **Prueba (archivo · función)**                                                  | **Estado**   |
|-----------|-------------------------------------------------|--------------------------------------------------|---------------------------------------------------------------------------------|--------------|
| **NO-01** | Página de Notion con sus 4 propiedades          | Extrae Tarea, Responsable, Estado y Fecha límite | test_agente_notion.py · test_normalizar_pagina_extrae_las_4_propiedades         | **Aprobado** |
| **NO-02** | Página con propiedades vacías                   | Las tolera sin fallar                            | test_agente_notion.py · test_normalizar_pagina_tolera_propiedades_vacias        | **Aprobado** |
| **NO-03** | Tarea completa                                  | Se mapea al esquema común de evidencia           | test_agente_notion.py · test_normalizar_tarea_mapea_al_esquema_comun            | **Aprobado** |
| **NO-04** | Tarea sin responsable                           | El autor queda en None y la tarea no se omite    | test_agente_notion.py · test_tarea_sin_responsable_deja_autor_en_none           | **Aprobado** |
| **NO-05** | Base con más de 20 tareas                       | El agente pide como máximo 20 tareas             | test_agente_notion.py · test_agente_notion_pide_como_maximo_20_tareas           | **Aprobado** |
| **NO-06** | HTTP 403 de Notion                              | Se registra el error y no se crea ninguna tarea  | test_agente_notion.py · test_error_403_se_registra_y_no_crea_tareas             | **Aprobado** |
| **NO-07** | Sin token configurado                           | Lanza un error de acceso claro                   | test_agente_notion.py · test_sin_token_lanza_error_de_acceso                    | **Aprobado** |
| **NO-08** | Respuesta paginada (next_cursor)                | El cliente pagina y respeta el máximo            | test_agente_notion.py · test_cliente_pagina_con_next_cursor_y_respeta_el_maximo | **Aprobado** |
| **NO-09** | El cliente recibe HTTP 403                      | Lo convierte en error de acceso                  | test_agente_notion.py · test_cliente_convierte_http_403_en_error_de_acceso      | **Aprobado** |
| **NO-10** | Token de Notion inválido durante el corte       | La fuente queda en «fallo»                       | test_fallos_fuentes.py · test_cp08_token_de_notion_invalido_queda_en_fallo      | **Aprobado** |
| **NO-11** | Credenciales rechazadas al consultar las tareas | No se inventan tareas                            | test_tareas_notion.py · test_credenciales_rechazadas_no_inventan_tareas         | **Aprobado** |
| **NO-12** | Error de red al consultar las tareas            | Queda como fallo controlado                      | test_tareas_notion.py · test_error_de_red_queda_como_fallo_controlado           | **Aprobado** |

Ilustración 2: Verificación de acceso a la base de Notion (propiedades Tarea, Responsable, Estado y Fecha límite)

![Verificación de acceso a la base de Notion (propiedades Tarea, Responsable, Estado y Fecha límite)](capturas/ilustracion-01.png)

*Fuente: backend/scripts/verificar_notion.py, docs/sprint1/evidencias/EN-002_consola.png*

## 4. Código de prueba

- [`test_agente_notion.py`](codigo/test_agente_notion.py) (original: `tests/test_agente_notion.py`)
- [`test_fallos_fuentes.py`](codigo/test_fallos_fuentes.py) (original: `tests/test_fallos_fuentes.py`)
- [`test_tareas_notion.py`](codigo/test_tareas_notion.py) (original: `tests/test_tareas_notion.py`)

## 5. Resultado

**12 aprobados de 12 casos.**
