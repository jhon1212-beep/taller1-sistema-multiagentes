# FUN-01 — Agente GitHub, lectura de actividad (CP-01 y CP-02)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Repositorio jhon1212-beep/taller1-sistema-multiagentes con token válido; respuestas simuladas 403/429 para el límite de la API; proyectos 1 y 2 del dataset

**Entorno:** El agente consulta commits, ramas, pull requests e issues, y los normaliza con autor y fecha

## 2. Datos técnicos

**Módulos:** agente_github.py, adaptadores/github/cliente.py y adaptador.py, normalizacion.py

**Método:** Prueba con API real (9 casos) y partición de equivalencia en pytest: lectura correcta, recurso inexistente, usuario sin token y límite de la API

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

**Prueba con la API real de GitHub** (2 de octubre de 2026, 22:45, hora de Trujillo)

| **Caso** | **Prueba**                             | **Endpoint**                 | **HTTP (esperado / obtenido)** | **Tiempo** | **Estado**   |
|----------|----------------------------------------|------------------------------|--------------------------------|------------|--------------|
| 01       | Validación del token                   | GET /user                    | 200 / 200                      | 582 ms     | **Aprobado** |
| 02       | Cuota autenticada                      | GET /rate_limit              | 200 / 200                      | 450 ms     | **Aprobado** |
| 03       | Metadatos del repositorio              | GET /repos/{repo}            | 200 / 200                      | 507 ms     | **Aprobado** |
| 04       | Commits normalizados (24)              | GET /repos/{repo}/commits    | 200 / 200                      | 841 ms     | **Aprobado** |
| 05       | Ramas (2)                              | GET /repos/{repo}/branches   | 200 / 200                      | 529 ms     | **Aprobado** |
| 06       | Pull requests (1)                      | GET /repos/{repo}/pulls      | 200 / 200                      | 603 ms     | **Aprobado** |
| 07       | Issues (0, con state=all)              | GET /repos/{repo}/issues     | 200 / 200                      | 528 ms     | **Aprobado** |
| 08       | Recurso inexistente (error controlado) | GET /repos/{repo}/contents/… | 404 / 404                      | 421 ms     | **Aprobado** |
| 09       | Usuario sin token (error controlado)   | GET /user                    | 401 / 401                      | 361 ms     | **Aprobado** |

**Pruebas automatizadas sobre el dataset**

| **Caso** | **Condición o entrada**                 | **Resultado esperado**                              | **Resultado obtenido**                                                           | **Estado**    |
|----------|-----------------------------------------|-----------------------------------------------------|----------------------------------------------------------------------------------|---------------|
| CP-01    | Commits del proyecto 1 y del proyecto 2 | Cada commit con autor y fecha, asociado a su equipo | Los commits salen con autor y fecha. Los dos equipos no se mezclan               | **Aprobado**  |
| CP-01    | Pull requests e issues                  | Leídos con autor y fecha                            | El dataset solo contiene commits; se verificaron con la API real (casos 06 y 07) | **Aprobado**  |
| CP-02    | Respuesta 403/429 con cuota agotada     | Solo la fuente GitHub queda degradada               | La fuente GitHub queda degradada y las otras siguen                              | **Aprobado**  |
| CP-02    | Otro equipo durante el límite           | Se sigue procesando                                 | El otro equipo se procesa con normalidad                                         | **Aprobado**  |
| CP-02    | Reintento programado                    | Se reprograma una ejecución futura                  | Se registra reintento_en_segundos, pero no se agenda la ejecución                | **Bloqueado** |

![Resultado de pytest para CP-01 a CP-08 (17 aprobadas, 6 bloqueadas con su motivo).](capturas/figura-01.png)

**Figura 3.** Resultado de pytest para CP-01 a CP-08 (17 aprobadas, 6 bloqueadas con su motivo).

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-01_a_CP-08_heredados.png*

<table>
<colgroup>
<col style="width: 50%" />
<col style="width: 50%" />
</colgroup>
<thead>
<tr class="header">
<th><p>![Caso 04: commits en GitHub, coherentes con los 24 de la API.](capturas/figura-02.jpg)</p>
<p><strong>Figura 4.</strong> Caso 04: commits en GitHub, coherentes con los 24 de la API.</p>
<p><em>Fuente: docs/sprint1/pruebas-github-por-caso/(capturas de GitHub)</em></p></th>
<th><p>![Caso 05: ramas main y chavez/ta006.](capturas/figura-03.jpg)</p>
<p><strong>Figura 5.</strong> Caso 05: ramas main y chavez/ta006.</p>
<p><em>Fuente: docs/sprint1/pruebas-github-por-caso/(capturas de GitHub)</em></p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

<table>
<colgroup>
<col style="width: 50%" />
<col style="width: 50%" />
</colgroup>
<thead>
<tr class="header">
<th><p>![Caso 06: un pull request abierto.](capturas/figura-04.jpg)</p>
<p><strong>Figura 6.</strong> Caso 06: un pull request abierto.</p>
<p><em>Fuente: docs/sprint1/pruebas-github-por-caso/(capturas de GitHub)</em></p></th>
<th><p>![Caso 08: GitHub responde 404 y el cliente lo trata como error controlado.](capturas/figura-05.jpg)</p>
<p><strong>Figura 7.</strong> Caso 08: GitHub responde 404 y el cliente lo trata como error controlado.</p>
<p><em>Fuente: docs/sprint1/pruebas-github-por-caso/(capturas de GitHub)</em></p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 4. Código de prueba

- [`test_agente_github.py`](codigo/test_agente_github.py) (original: `tests/test_agente_github.py`)
- [`test_github_resiliencia.py`](codigo/test_github_resiliencia.py) (original: `tests/test_github_resiliencia.py`)

## 5. Resultado

**13 aprobados, 1 bloqueados de 14 verificaciones.**
