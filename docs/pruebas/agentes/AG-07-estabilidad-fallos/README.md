# AG-07 — Estabilidad ante fallos de las fuentes

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Estabilidad ante fallos de las fuentes**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

| **ID**    | **Caso / condición de entrada**                                      | **Resultado esperado**                           | **Prueba (archivo · función)**                                                          | **Estado**   |
|-----------|----------------------------------------------------------------------|--------------------------------------------------|-----------------------------------------------------------------------------------------|--------------|
| **ES-01** | CP-18: una fuente cae durante el corte                               | No dispara alertas de inactividad por esa fuente | test_cp12_cp19.py · test_cp18_una_fuente_caida_no_dispara_alertas_de_inactividad        | **Aprobado** |
| **ES-02** | Errores transitorios (5xx, 429, red)                                 | Se reintentan                                    | test_ta030_estabilidad.py · test_errores_transitorios_se_reintentan                     | **Aprobado** |
| **ES-03** | Errores permanentes (credenciales, permisos, referencia mal escrita) | No se reintentan                                 | test_ta030_estabilidad.py · test_errores_permanentes_no_se_reintentan                   | **Aprobado** |
| **ES-04** | Fuente colgada                                                       | Se corta por tiempo y queda en «fallo»           | test_ta030_estabilidad.py · test_fuente_colgada_se_corta_por_tiempo                     | **Aprobado** |
| **ES-05** | Fallo pasajero de GitHub                                             | La fuente ya no queda en «fallo»                 | test_ta030_estabilidad.py · test_fallo_pasajero_de_github_ya_no_deja_la_fuente_en_fallo | **Aprobado** |
| **ES-06** | Fallo persistente                                                    | Queda en «fallo» e informa sus intentos          | test_ta030_estabilidad.py · test_fallo_persistente_queda_en_fallo_con_sus_intentos      | **Aprobado** |
| **ES-07** | Fuente lenta                                                         | No detiene el corte de las demás                 | test_ta030_estabilidad.py · test_fuente_lenta_no_detiene_el_corte                       | **Aprobado** |

Ilustración 14: CP-16 a CP-19: privacidad, validación funcional, fuente caída y respaldo ante 429

![CP-16 a CP-19: privacidad, validación funcional, fuente caída y respaldo ante 429](capturas/ilustracion-01.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-16_CP-17_CP-18_CP-19.png*

![captura](capturas/ilustracion-02.png)*Fuente: ejecución propia del equipo*

## 4. Código de prueba

- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)
- [`test_ta030_estabilidad.py`](codigo/test_ta030_estabilidad.py) (original: `tests/unit/test_ta030_estabilidad.py`)

## 5. Resultado

**7 aprobados de 7 casos.**
