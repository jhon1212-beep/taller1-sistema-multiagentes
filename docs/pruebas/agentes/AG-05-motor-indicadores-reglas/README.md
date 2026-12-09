# AG-05 — Motor de indicadores y reglas

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Motor de indicadores y reglas**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

Definiciones: I1 = tareas «Listo» ÷ total × 100; I2 = tareas «Sin empezar» o «En curso» ÷ total × 100; I3 = tareas no «Listo» con fecha límite anterior al corte; I4 = días desde la última evidencia hasta el corte. R1: tarea vencida. R2: tarea en curso sin ediciones por más de 7 días. R3: repositorio sin commits en 7 días. R4: Drive sin cambios en 14 días. R5: commit reciente cuyo mensaje no coincide con los archivos que cambió.

| **ID**    | **Caso / condición de entrada**               | **Resultado esperado**                                       | **Prueba (archivo · función)**                                                       | **Estado**   |
|-----------|-----------------------------------------------|--------------------------------------------------------------|--------------------------------------------------------------------------------------|--------------|
| **MO-01** | CP-11: dataset de TA-017                      | Los valores del motor coinciden con la hoja calculada a mano | test_motor_indicadores.py · test_cp11_coincide_con_la_hoja                           | **Aprobado** |
| **MO-02** | Otra fecha de corte                           | El corte es configurable                                     | test_motor_indicadores.py · test_la_fecha_de_corte_es_configurable                   | **Aprobado** |
| **MO-03** | Proyecto sin tareas                           | I1 e I2 valen None                                           | test_motor_indicadores.py · test_sin_tareas_i1_i2_son_none                           | **Aprobado** |
| **MO-04** | Tarea con fecha límite igual al día del corte | No está vencida (límite exclusivo)                           | test_motor_indicadores.py · test_limite_el_mismo_dia_del_corte_no_esta_vencida       | **Aprobado** |
| **MO-05** | Sin actividad en GitHub ni Drive              | Genera R3 y R4 sin evidencia asociada                        | test_motor_indicadores.py · test_sin_actividad_genera_r3_y_r4_sin_evidencia_asociada | **Aprobado** |
| **MO-06** | Fecha de corte inválida                       | Lanza un error de validación                                 | test_motor_indicadores.py · test_fecha_de_corte_invalida                             | **Aprobado** |
| **MO-07** | Evidencias posteriores al corte               | Se ignoran                                                   | test_motor_reglas.py · test_las_evidencias_posteriores_al_corte_se_ignoran           | **Aprobado** |
| **MO-08** | CP-12: tarea vencida                          | R1 con su evidencia de origen                                | test_cp12_cp19.py · test_cp12_r1_tarea_vencida_con_su_evidencia                      | **Aprobado** |
| **MO-09** | CP-13: tarea en curso sin ediciones           | R2 con su evidencia                                          | test_cp12_cp19.py · test_cp13_r2_tarea_en_curso_sin_ediciones_con_su_evidencia       | **Aprobado** |
| **MO-10** | CP-14: repositorio sin commits                | R3 con su evidencia                                          | test_cp12_cp19.py · test_cp14_r3_repositorio_sin_commits_con_su_evidencia            | **Aprobado** |
| **MO-11** | CP-15: carpeta de Drive sin cambios           | R4 con su evidencia                                          | test_cp12_cp19.py · test_cp15_r4_carpeta_de_drive_sin_cambios_con_su_evidencia       | **Aprobado** |
| **MO-12** | R2 en el umbral de 7 días                     | No se dispara en el límite y sí al superarlo                 | test_motor_reglas.py · test_r2_umbral_de_7_dias                                      | **Aprobado** |
| **MO-13** | R4 en el umbral de 14 días y fuente vacía     | Se dispara según el umbral                                   | test_motor_reglas.py · test_r4_umbral_de_14_dias_y_fuente_vacia                      | **Aprobado** |
| **MO-14** | Cualquier alerta generada                     | Apunta a su evidencia de origen                              | test_motor_reglas.py · test_toda_alerta_tiene_evidencia_de_origen                    | **Aprobado** |
| **MO-15** | R5: mensaje y archivos incoherentes           | Devuelve un motivo                                           | test_r5_coherencia_commits.py · test_casos_incoherentes_dan_un_motivo                | **Aprobado** |
| **MO-16** | R5: mensaje y archivos coherentes             | No devuelve motivo                                           | test_r5_coherencia_commits.py · test_casos_coherentes_no_dan_motivo                  | **Aprobado** |

Ilustración 8: CP-11: el motor reproduce los valores de la hoja de TA-017

![CP-11: el motor reproduce los valores de la hoja de TA-017](capturas/ilustracion-01.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-11_motor_vs_hoja.png*

Ilustración 9: CP-12 a CP-15: una alerta por regla R1–R4, cada una con su evidencia

![CP-12 a CP-15: una alerta por regla R1–R4, cada una con su evidencia](capturas/ilustracion-02.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-12_a_CP-15_alertas_R1_R4.png*

Ilustración 10: Alerta R5 en el panel: el motivo explica la incoherencia sin acusar al estudiante

![Alerta R5 en el panel: el motivo explica la incoherencia sin acusar al estudiante](capturas/ilustracion-03.png)

*Fuente: docs/sprint2/evidencias/semana12/r5_alerta_commit.png*

## 4. Código de prueba

- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)
- [`test_motor_indicadores.py`](codigo/test_motor_indicadores.py) (original: `tests/unit/test_motor_indicadores.py`)
- [`test_motor_reglas.py`](codigo/test_motor_reglas.py) (original: `tests/unit/test_motor_reglas.py`)
- [`test_r5_coherencia_commits.py`](codigo/test_r5_coherencia_commits.py) (original: `tests/unit/test_r5_coherencia_commits.py`)

## 5. Resultado

**16 aprobados de 16 casos.**
