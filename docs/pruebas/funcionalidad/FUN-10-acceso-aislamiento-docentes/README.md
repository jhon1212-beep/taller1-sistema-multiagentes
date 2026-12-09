# FUN-10 — Acceso y aislamiento por docente (CP-08)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Docente autorizado, segundo docente, solicitud sin sesión y credenciales incorrectas

**Entorno:** La API exige token y devuelve solo los proyectos del docente que consulta

## 2. Datos técnicos

**Módulos:** autenticacion/rutas.py y servicio.py, proyectos/rutas.py

**Método:** Partición de equivalencia: docente propio, docente ajeno, sin sesión, credenciales incorrectas

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                 | **Resultado esperado**                  | **Resultado obtenido**                                          | **Estado**    |
|----------|-----------------------------------------|-----------------------------------------|-----------------------------------------------------------------|---------------|
| CP-08    | Un docente consulta el proyecto de otro | La API responde 404 sin devolver datos  | Responde 404                                                    | **Aprobado**  |
| CP-08    | Solicitud sin sesión válida             | Se rechaza                              | No hay docente asociado y la solicitud se rechaza               | **Aprobado**  |
| CP-08    | Rutas de proyectos                      | Protegidas y aisladas por docente       | Protegidas y aisladas                                           | **Aprobado**  |
| CP-08    | Credenciales incorrectas                | El servidor rechaza el inicio de sesión | Muestra «Correo o contraseña incorrectos»                       | **Aprobado**  |
| CP-08    | Estudiante consulta solo su equipo      | Acceso solo a su equipo                 | El sistema es solo para el docente y no tiene rol de estudiante | **No aplica** |

<table>
<colgroup>
<col style="width: 50%" />
<col style="width: 50%" />
</colgroup>
<thead>
<tr class="header">
<th><p>![Inicio de sesión rechazado por el servidor.](capturas/figura-01.png)</p>
<p><strong>Figura 27.</strong> Inicio de sesión rechazado por el servidor.</p>
<p><em>Fuente: docs/sprint2/evidencias/semana10/TA-039_02_login_rechazado_por_el_servidor.png</em></p></th>
<th><p>![Ruta protegida: respuesta 401 sin token.](capturas/figura-02.png)</p>
<p><strong>Figura 28.</strong> Ruta protegida: respuesta 401 sin token.</p>
<p><em>Fuente: docs/sprint2/evidencias/TA-022_401_sin_token.png</em></p></th>
</tr>
</thead>
<tbody>
</tbody>
</table>

## 4. Código de prueba

- [`test_proyectos.py`](codigo/test_proyectos.py) (original: `tests/test_proyectos.py`)
- [`test_autenticacion_real.py`](codigo/test_autenticacion_real.py) (original: `tests/test_autenticacion_real.py`)
- [`test_seguridad.py`](codigo/test_seguridad.py) (original: `tests/test_seguridad.py`)

## 5. Resultado

**4 aprobados de 4 verificaciones.**
