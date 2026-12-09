# FUN-09 — Validación funcional PASS y FAIL (CP-17)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** URL pública del proyecto y elemento esperado; un proyecto con URL que responde y otro con URL que falla

**Entorno:** El Agente de Validación ejecuta la comprobación (HTTP 200 y elemento presente), la registra y la muestra en la pestaña «Validación web»

## 2. Datos técnicos

**Módulos:** validacion/servicio.py, rutas.py, adaptadores/github_actions.py y falso.py

**Método:** Partición de equivalencia: URL válida y URL que falla; las pruebas automatizadas usan el ejecutor de prueba

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                   | **Resultado esperado**                                        | **Resultado obtenido**                              | **Estado**   |
|----------|-------------------------------------------|---------------------------------------------------------------|-----------------------------------------------------|--------------|
| CP-17    | URL que responde con el elemento presente | Resultado PASS registrado y consultable                       | PASS registrado el 10/11/2026 con duración de 1,2 s | **Aprobado** |
| CP-17    | URL que falla                             | Resultado FAIL registrado, con enlace a la captura            | FAIL registrado con enlace a la captura             | **Aprobado** |
| HU-008   | Rutas de consulta con login real          | Cada docente ve solo sus validaciones; las rutas exigen token | Se cumple en las pruebas de las dos rutas           | **Aprobado** |

![Validación con resultado PASS.](capturas/figura-01.png)

**Figura 25.** Validación con resultado PASS.

*Fuente: docs/sprint2/evidencias/semana11/TA-044_PASS_1_resultado.png*

![Validación con resultado FAIL y enlace a la captura.](capturas/figura-02.png)

**Figura 26.** Validación con resultado FAIL y enlace a la captura.

*Fuente: docs/sprint2/evidencias/semana11/TA-044_FAIL_1_resultado.png*

## 4. Código de prueba

- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)
- [`test_validacion_contrato.py`](codigo/test_validacion_contrato.py) (original: `tests/unit/test_validacion_contrato.py`)
- [`validar-url.mjs`](codigo/validar-url.mjs) (original: `e2e/validar-url.mjs`)

## 5. Resultado

**3 aprobados de 3 verificaciones.**
