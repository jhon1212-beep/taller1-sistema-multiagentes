# FUN-02 — Agente Notion, tareas con campos faltantes (CP-03)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Base de tareas con una tarea completa y tareas sin responsable, sin fecha o sin ambos campos; token de Notion válido y no válido

**Entorno:** El agente lee las tareas y conserva responsable, estado y fecha límite

## 2. Datos técnicos

**Módulos:** agente_notion.py, adaptadores/notion, normalizacion.py

**Método:** Partición de equivalencia: tarea completa y tarea con campos faltantes; token válido y no válido

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                  | **Resultado esperado**                                      | **Resultado obtenido**                                           | **Estado**   |
|----------|------------------------------------------|-------------------------------------------------------------|------------------------------------------------------------------|--------------|
| CP-03    | Tarea con campos faltantes               | La tarea no se omite y el campo faltante queda identificado | La tarea se conserva y el campo faltante se identifica           | **Aprobado** |
| CP-03    | Dataset de demostración                  | Responsable, estado y fecha se conservan                    | Los valores coinciden con los del dataset                        | **Aprobado** |
| RN-002   | Token de Notion no válido                | La fuente queda en fallo y el sistema continúa              | La fuente queda marcada como fallida                             | **Aprobado** |
| TA-039   | Tareas en pantalla frente a API y origen | Las tres listas coinciden                                   | 20 tareas en pantalla, 20 en la API y 20 en el origen: coinciden | **Aprobado** |

![Pestaña Notion del proyecto con las 20 tareas leídas desde la API.](capturas/figura-01.png)

**Figura 8.** Pestaña Notion del proyecto con las 20 tareas leídas desde la API.

*Fuente: docs/sprint2/evidencias/semana10/TA-039_06_tareas_notion.png*

En la corrida con fuentes reales (TA-030), Notion respondió «ok» con 20 evidencias en 1096 ms.

## 4. Código de prueba

- [`test_agente_notion.py`](codigo/test_agente_notion.py) (original: `tests/test_agente_notion.py`)
- [`test_tareas_notion.py`](codigo/test_tareas_notion.py) (original: `tests/test_tareas_notion.py`)

## 5. Resultado

**4 aprobados de 4 verificaciones.**
