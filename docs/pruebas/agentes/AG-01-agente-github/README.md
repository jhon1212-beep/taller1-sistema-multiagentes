# AG-01 — Agente GitHub

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Agente GitHub**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

<table>
<colgroup>
<col style="width: 100%" />
</colgroup>
<tbody>
<tr class="odd">
<p>Comando a ejecutar desde la raíz del repositorio, con el entorno virtual activo:</p>
<p>python -m pytest tests/test_agente_github.py tests/test_agente_notion.py tests/test_agente_drive.py tests/test_github_resiliencia.py tests/test_fallos_fuentes.py tests/test_tareas_notion.py -v</p>
<p><em>Pegar la captura completa de la salida, con los PASSED de las 35 pruebas y la línea final.</em></p></td>
</tr>
</tbody>
</table>

*Fuente: ejecución propia del equipo*

![captura](capturas/ilustracion-01.png)

![captura](capturas/ilustracion-02.png)

| **ID**    | **Caso / condición de entrada**                             | **Resultado esperado**                                      | **Prueba (archivo · función)**                                                    | **Estado**   |
|-----------|-------------------------------------------------------------|-------------------------------------------------------------|-----------------------------------------------------------------------------------|--------------|
| **GH-01** | Commit devuelto por la API con todos sus campos             | Se normaliza al esquema común de evidencia                  | test_agente_github.py · test_normalizar_commit_mapea_los_campos_al_esquema_comun  | **Aprobado** |
| **GH-02** | Commit sin autor                                            | El autor queda como «desconocido» y no se rompe la lectura  | test_agente_github.py · test_normalizar_commit_usa_desconocido_si_falta_el_autor  | **Aprobado** |
| **GH-03** | Repositorio con más de 20 commits                           | El agente pide como máximo 20 commits                       | test_agente_github.py · test_agente_github_pide_como_maximo_20_commits            | **Aprobado** |
| **GH-04** | La API de GitHub falla                                      | El agente devuelve un error controlado y no lanza excepción | test_agente_github.py · test_agente_github_devuelve_error_si_la_api_falla         | **Aprobado** |
| **GH-05** | Límite de la API (HTTP 403 y 429)                           | El error HTTP se convierte en un error controlado           | test_github_resiliencia.py · test_limite_http_se_convierte_en_error_controlado    | **Aprobado** |
| **GH-06** | Error de la API o caída de red                              | Se convierte en un error controlado                         | test_github_resiliencia.py · test_fallo_api_se_convierte_en_error_controlado      | **Aprobado** |
| **GH-07** | Fallo con una sincronización previa y otro equipo pendiente | Conserva los datos previos y sigue con el otro equipo       | test_github_resiliencia.py · test_fallo_conserva_datos_y_continua_con_otro_equipo | **Aprobado** |
| **GH-08** | GitHub caído durante el corte                               | La fuente queda en «fallo» y las demás siguen               | test_fallos_fuentes.py · test_cp16_github_caido_queda_en_fallo                    | **Aprobado** |

## 4. Código de prueba

- [`test_agente_drive.py`](codigo/test_agente_drive.py) (original: `tests/test_agente_drive.py`)
- [`test_agente_github.py`](codigo/test_agente_github.py) (original: `tests/test_agente_github.py`)
- [`test_agente_notion.py`](codigo/test_agente_notion.py) (original: `tests/test_agente_notion.py`)
- [`test_fallos_fuentes.py`](codigo/test_fallos_fuentes.py) (original: `tests/test_fallos_fuentes.py`)
- [`test_github_resiliencia.py`](codigo/test_github_resiliencia.py) (original: `tests/test_github_resiliencia.py`)
- [`test_tareas_notion.py`](codigo/test_tareas_notion.py) (original: `tests/test_tareas_notion.py`)

## 5. Resultado

**8 aprobados de 8 casos.**
