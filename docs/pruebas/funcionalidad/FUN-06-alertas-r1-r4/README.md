# FUN-06 — Alertas R1–R4 con su evidencia (CP-07 y CP-12 a CP-15)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Proyecto 2 «estancado» del dataset y un corte con tareas vencidas, tareas sin ediciones, repositorio sin commits y carpeta de Drive sin cambios

**Entorno:** El motor genera una alerta por regla y la explicación; cada alerta enlaza la evidencia que la originó

## 2. Datos técnicos

**Módulos:** motor.py, explicacion.py, coherencia.py (regla R5)

**Método:** Valores límite (los umbrales en el límite no disparan la alerta) y verificación de la evidencia de origen

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                                    | **Resultado esperado**                       | **Resultado obtenido**                          | **Estado**    |
|----------|------------------------------------------------------------|----------------------------------------------|-------------------------------------------------|---------------|
| CP-12    | R1: tarea no completada con fecha límite anterior al corte | Una alerta R1 con la tarea de Notion         | Alerta R1 con su evidencia                      | **Aprobado**  |
| CP-13    | R2: tarea en curso sin ediciones por más de 7 días         | Una alerta R2 con la tarea de Notion         | Alerta R2 con su evidencia                      | **Aprobado**  |
| CP-14    | R3: repositorio sin commits en los 7 días previos al corte | Una alerta R3 con el último commit de GitHub | Alerta R3 con su evidencia                      | **Aprobado**  |
| CP-15    | R4: carpeta de Drive sin cambios                           | Una alerta R4 con el archivo de Drive        | Alerta R4 con su evidencia                      | **Aprobado**  |
| CP-07    | Valor justo en el umbral                                   | El límite es exclusivo: no dispara la alerta | No se genera la alerta en el límite             | **Aprobado**  |
| CP-07    | Semáforo verde, amarillo y rojo                            | Clasificación según umbrales aprobados       | Solo existen las alertas R1–R4; no hay semáforo | **Bloqueado** |

![Resultado de pytest para CP-12 a CP-15: una alerta por regla con su evidencia.](capturas/figura-01.png)

**Figura 16.** Resultado de pytest para CP-12 a CP-15: una alerta por regla con su evidencia.

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-12_a_CP-15_alertas_R1_R4.png*

![Lista de alertas del corte 12/10/2026 en el sistema conectado (reglas R1 y R2).](capturas/figura-02.png)

**Figura 17.** Lista de alertas del corte 12/10/2026 en el sistema conectado (reglas R1 y R2).

*Fuente: docs/sprint2/evidencias/semana11/TA-040_03_lista_de_alertas.png*

![Detalle de una alerta R1: explicación y evidencia de origen.](capturas/figura-03.png)

**Figura 18.** Detalle de una alerta R1: explicación y evidencia de origen.

*Fuente: docs/sprint2/evidencias/semana11/TA-040_04_detalle_alerta_R1.png*

![Detalle de una alerta R2: tarea en curso sin ediciones.](capturas/figura-04.png)

**Figura 19.** Detalle de una alerta R2: tarea en curso sin ediciones.

*Fuente: docs/sprint2/evidencias/semana11/TA-040_04_detalle_alerta_R2.png*

![Regla adicional R5: commit a revisar, con el mensaje y los archivos modificados.](capturas/figura-05.png)

**Figura 20.** Regla adicional R5: commit a revisar, con el mensaje y los archivos modificados.

*Fuente: docs/sprint2/evidencias/semana12/r5_alerta_commit.png*

## 4. Código de prueba

- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)
- [`test_motor_reglas.py`](codigo/test_motor_reglas.py) (original: `tests/unit/test_motor_reglas.py`)

## 5. Resultado

**5 aprobados, 1 bloqueados de 6 verificaciones.**
