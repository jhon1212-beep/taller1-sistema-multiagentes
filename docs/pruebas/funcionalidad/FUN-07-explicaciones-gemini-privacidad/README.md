# FUN-07 — Explicaciones con Gemini y privacidad (CP-16 y CP-19)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Alertas del proyecto 2 con nombres reales de integrantes; error 429 simulado del servicio de Gemini

**Entorno:** Las explicaciones se generan con Gemini; si falla, se usa la plantilla y la alerta queda marcada

## 2. Datos técnicos

**Módulos:** pseudonymizer.py, adaptadores/gemini.py, plantilla.py, resilient.py

**Método:** Tabla de decisión: Gemini disponible o error 429; verificación del texto enviado al modelo

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**    | **Resultado esperado**                                | **Resultado obtenido**                                                      | **Estado**   |
|----------|----------------------------|-------------------------------------------------------|-----------------------------------------------------------------------------|--------------|
| CP-16    | Alertas con nombres reales | El prompt enviado a Gemini no contiene nombres reales | Se sustituyen los nombres por alias; 6 pruebas del seudonimizador aprobadas | **Aprobado** |
| CP-19    | Gemini responde 429        | Se usa la plantilla y cada alerta queda marcada       | 7 alertas con origen «plantilla», 7 respaldos y motivo rate_limit           | **Aprobado** |

![Resultado de pytest para CP-16 a CP-19 (8 aprobadas).](capturas/figura-01.png)

**Figura 21.** Resultado de pytest para CP-16 a CP-19 (8 aprobadas).

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-16_CP-17_CP-18_CP-19.png*

<table>
<colgroup>
<col style="width: 50%" />
<col style="width: 50%" />
</colgroup>
<thead>
<tr class="header">
<th><p>![Pruebas del seudonimizador: 6 aprobadas.](capturas/figura-02.png)</p>
<p><strong>Figura 22.</strong> Pruebas del seudonimizador: 6 aprobadas.</p>
<p><em>Fuente: docs/sprint2/evidencias/TA-023_cp4_pseudonymizer.png</em></p></th>
<th><p>![Corrida con error 429: las 7 alertas usan la plantilla.](capturas/figura-03.png)</p>
<p><strong>Figura 23.</strong> Corrida con error 429: las 7 alertas usan la plantilla.</p>
<p><em>Fuente: docs/sprint2/evidencias/TA-023_429.png</em></p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 4. Código de prueba

- [`test_pseudonymizer.py`](codigo/test_pseudonymizer.py) (original: `tests/unit/test_pseudonymizer.py`)
- [`test_explanation_generators.py`](codigo/test_explanation_generators.py) (original: `tests/unit/test_explanation_generators.py`)
- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)

## 5. Resultado

**2 aprobados de 2 verificaciones.**
