# FUN-05 — Indicadores I1–I4 y avance (CP-06, CP-09 y CP-11)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Cuatro tareas del equipo (una terminada); dataset de TA-017; hoja de cálculo de referencia; fecha de corte

**Entorno:** El motor calcula los indicadores y los guarda con su corte; la API los expone al frontend

## 2. Datos técnicos

**Módulos:** motor_indicadores.py, motor.py, adaptadores/sql.py, rutas.py

**Método:** Comparación del resultado del motor con la hoja de cálculo; valores límite en la fecha del corte

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                              | **Resultado esperado**                                                                | **Resultado obtenido**                                                                                   | **Estado**   |
|----------|------------------------------------------------------|---------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------|--------------|
| CP-06    | Una de cuatro tareas terminada y luego dos de cuatro | 25 % con 3 pendientes y luego 50 % con 2 pendientes                                   | El avance pasa de 25 % a 50 %                                                                            | **Aprobado** |
| CP-11    | Motor frente a la hoja de TA-017                     | Los valores coinciden                                                                 | Coinciden; también con fecha de corte configurable, sin tareas, evidencias como objetos y fecha inválida | **Aprobado** |
| CP-11    | Tarea con fecha límite el mismo día del corte        | No está vencida                                                                       | No se marca como vencida                                                                                 | **Aprobado** |
| CP-09    | Consulta de cortes e historial por API               | Corte por día local, un corte por proyecto y día, historial ordenado, rutas con token | 11 pruebas aprobadas contra PostgreSQL; cada ruta responde en menos de 2 s                               | **Aprobado** |

![Dashboard con los indicadores del corte y el estado de las fuentes.](capturas/figura-01.png)

**Figura 13.** Dashboard con los indicadores del corte y el estado de las fuentes.

*Fuente: docs/sprint2/evidencias/semana11/TA-040_02_dashboard_corte_12_oct.png*

<table>
<colgroup>
<col style="width: 50%" />
<col style="width: 50%" />
</colgroup>
<thead>
<tr class="header">
<th><p>![CP-11: el motor coincide con la hoja (7 aprobadas).](capturas/figura-02.png)</p>
<p><strong>Figura 14.</strong> CP-11: el motor coincide con la hoja (7 aprobadas).</p>
<p><em>Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-11_motor_vs_hoja.png</em></p></th>
<th><p>![CP-09: consulta de cortes por la API (11 aprobadas).](capturas/figura-03.png)</p>
<p><strong>Figura 15.</strong> CP-09: consulta de cortes por la API (11 aprobadas).</p>
<p><em>Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-09_consulta_api.png</em></p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 4. Código de prueba

- [`test_motor_indicadores.py`](codigo/test_motor_indicadores.py) (original: `tests/unit/test_motor_indicadores.py`)
- [`test_ta018_cutoff_history.py`](codigo/test_ta018_cutoff_history.py) (original: `tests/integration/test_ta018_cutoff_history.py`)
- [`test_ta022_supervision_api.py`](codigo/test_ta022_supervision_api.py) (original: `tests/integration/test_ta022_supervision_api.py`)

## 5. Resultado

**4 aprobados de 4 verificaciones.**
