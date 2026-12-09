# AG-06 — Explicación de alertas y privacidad (Gemini)

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Explicación de alertas y privacidad (Gemini)**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

| **ID**    | **Caso / condición de entrada** | **Resultado esperado**                                           | **Prueba (archivo · función)**                                                               | **Estado**   |
|-----------|---------------------------------|------------------------------------------------------------------|----------------------------------------------------------------------------------------------|--------------|
| **EX-01** | CP-16: prompt enviado a Gemini  | No contiene los nombres reales de los integrantes                | test_cp12_cp19.py · test_cp16_el_prompt_de_gemini_no_lleva_nombres_reales                    | **Aprobado** |
| **EX-02** | Autores repetidos entre alertas | Los alias (Member N) son estables y siguen el orden de aparición | test_pseudonymizer.py · test_aliases_are_stable_and_follow_order_of_appearance               | **Aprobado** |
| **EX-03** | Autor desconocido o ausente     | Nunca devuelve un nombre                                         | test_pseudonymizer.py · test_unknown_or_missing_author_never_returns_a_name                  | **Aprobado** |
| **EX-04** | CP-19: Gemini responde HTTP 429 | Se usa la plantilla y cada alerta queda marcada como respaldo    | test_cp12_cp19.py · test_cp19_error_429_de_gemini_usa_la_plantilla_y_lo_marca_en_cada_alerta | **Aprobado** |
| **EX-05** | Gemini responde bien            | No se registra ningún respaldo                                   | test_explanation_generators.py · test_successful_gemini_does_not_record_a_fallback           | **Aprobado** |
| **EX-06** | Corte con varias alertas        | Una sola llamada a Gemini para todas, en orden                   | test_ta046_gemini_por_lote.py · test_una_sola_llamada_para_todas_las_alertas_y_en_orden      | **Aprobado** |
| **EX-07** | Corte sin alertas               | No se llama a Gemini                                             | test_ta046_gemini_por_lote.py · test_sin_alertas_no_se_llama_a_gemini                        | **Aprobado** |
| **EX-08** | Respuesta de Gemini incompleta  | No asigna explicaciones a la alerta equivocada                   | test_ta046_gemini_por_lote.py · test_respuesta_incompleta_no_asigna_mal_las_explicaciones    | **Aprobado** |
| **EX-09** | Llamadas seguidas a Gemini      | Espera entre llamadas para respetar 5 solicitudes por minuto     | test_explanation_generators.py · test_gemini_waits_between_calls_to_respect_5_rpm            | **Aprobado** |

Ilustración 11: Pruebas de seudonimización: los nombres reales no llegan al prompt

![Pruebas de seudonimización: los nombres reales no llegan al prompt](capturas/ilustracion-01.png)

*Fuente: docs/sprint2/evidencias/TA-023_cp4_pseudonymizer.png*

Ilustración 12: Simulación de error 429 de Gemini: las 7 alertas usan la plantilla y se registran 7 respaldos

![Simulación de error 429 de Gemini: las 7 alertas usan la plantilla y se registran 7 respaldos](capturas/ilustracion-02.png)

*Fuente: docs/sprint2/evidencias/TA-023_429.png*

Ilustración 13: Traza del Supervisor en LangSmith con las llamadas del nodo explain a Gemini

![Traza del Supervisor en LangSmith con las llamadas del nodo explain a Gemini](capturas/ilustracion-03.png)

*Fuente: docs/sprint2/evidencias/TA-023_traza_langsmith.png*

## 4. Código de prueba

- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)
- [`test_explanation_generators.py`](codigo/test_explanation_generators.py) (original: `tests/unit/test_explanation_generators.py`)
- [`test_pseudonymizer.py`](codigo/test_pseudonymizer.py) (original: `tests/unit/test_pseudonymizer.py`)
- [`test_ta046_gemini_por_lote.py`](codigo/test_ta046_gemini_por_lote.py) (original: `tests/unit/test_ta046_gemini_por_lote.py`)

## 5. Resultado

**9 aprobados de 9 casos.**
