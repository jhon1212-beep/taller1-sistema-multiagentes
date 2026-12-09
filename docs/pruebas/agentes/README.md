# Plan de pruebas de agentes — Grupo 12 (27/11/2026)

## Componentes

| ID | Componente | Casos | Estado | Carpeta |
| --- | --- | --- | --- | --- |
| AG-01 | Agente GitHub | 8 | 8 aprobados de 8 casos | [AG-01-agente-github](AG-01-agente-github/) |
| AG-02 | Agente Notion | 12 | 12 aprobados de 12 casos | [AG-02-agente-notion](AG-02-agente-notion/) |
| AG-03 | Agente Drive | 9 | 9 aprobados de 9 casos | [AG-03-agente-drive](AG-03-agente-drive/) |
| AG-04 | Agente Supervisor (grafo LangGraph) | 13 | 12 aprobados, 1 omitido(s) de 13 casos | [AG-04-supervisor-langgraph](AG-04-supervisor-langgraph/) |
| AG-05 | Motor de indicadores y reglas | 16 | 16 aprobados de 16 casos | [AG-05-motor-indicadores-reglas](AG-05-motor-indicadores-reglas/) |
| AG-06 | Explicación de alertas y privacidad (Gemini) | 9 | 9 aprobados de 9 casos | [AG-06-explicacion-privacidad-gemini](AG-06-explicacion-privacidad-gemini/) |
| AG-07 | Estabilidad ante fallos de las fuentes | 7 | 7 aprobados de 7 casos | [AG-07-estabilidad-fallos](AG-07-estabilidad-fallos/) |
| AG-08 | Validación funcional y consulta de resultados | 7 | 7 aprobados de 7 casos | [AG-08-validacion-consulta-resultados](AG-08-validacion-consulta-resultados/) |

---

# 1. Introducción

Este documento define cómo se prueban los agentes del sistema y registra los resultados de la ejecución. El sistema es una aplicación web para el docente: tres agentes de fuente (GitHub, Notion y Drive) obtienen la evidencia de cada proyecto, un Agente Supervisor las coordina con un grafo de LangGraph, un motor determinista calcula los indicadores I1–I4 y las alertas R1–R5, y Gemini redacta la explicación de cada alerta.

## 1.1 Objetivo

Verificar que cada agente cumple su contrato, que el Supervisor consolida las fuentes sin mezclar proyectos ni duplicar evidencia, que el sistema sigue funcionando cuando una fuente falla, y que los datos personales de los estudiantes no llegan a Gemini.

## 1.2 Qué se prueba y qué no

- Se prueba: los agentes de fuente, el Supervisor, el motor de indicadores y reglas, el generador de explicaciones, la seudonimización, la estabilidad ante fallos, el registro de la validación funcional (CP-17) y las rutas de consulta que exponen el resultado.

- No se prueba aquí: la interfaz de usuario ni el rendimiento. La usabilidad y la carga tienen sus propios informes en el repositorio (carpetas pruebas_usabilidad y docs/carga).

## 1.3 Documentos de referencia

- docs/arquitectura.md: monolito modular, arquitectura hexagonal y patrón supervisor jerárquico.

- docs/sprint1/TA-003.md: plan de pruebas CP-01 a CP-08 (historias HU-001 a HU-006).

- backend/app/modulos/supervision/README.md: definición de I1–I4 y R1–R5.

- tests/integration/test_cp12_cp19.py: automatización de CP-12 a CP-19 (TA-049).

# 2. Componentes bajo prueba

| **Componente**           | **Ubicación en el repositorio**                                                                     | **Función**                                                          |
|--------------------------|-----------------------------------------------------------------------------------------------------|----------------------------------------------------------------------|
| **Agente GitHub**        | evidencias/agentes/agente_github.py · adaptadores/github/                                           | Lee commits (máximo 20) y los normaliza al esquema común             |
| **Agente Notion**        | evidencias/agentes/agente_notion.py · adaptadores/notion/                                           | Lee tareas (máximo 20) con responsable, estado y fecha límite        |
| **Agente Drive**         | evidencias/agentes/agente_drive.py · adaptadores/drive/                                             | Lee documentos (máximo 10); es opcional por proyecto                 |
| **Supervisor**           | supervision/grafo/supervisor.py · construir_grafo.py                                                | Valida el corte, despacha a los tres agentes en paralelo y consolida |
| **Motor de indicadores** | supervision/motor_indicadores.py · coherencia.py                                                    | Calcula I1–I4 y las alertas R1–R5 sin LLM                            |
| **Explicación**          | supervision/explicacion.py · adaptadores/gemini.py · plantilla.py · resilient.py · pseudonymizer.py | Redacta cada alerta con Gemini, con respaldo de plantilla            |
| **Estabilidad**          | supervision/estabilidad.py                                                                          | Reintenta errores transitorios y corta fuentes colgadas              |
| **Validación**           | validacion/servicio.py · rutas.py                                                                   | Registra y consulta la validación funcional PASS/FAIL (CP-17)        |

# 3. Estrategia de pruebas

## 3.1 Niveles

| **Nivel**                      | **Qué comprueba**                                                                                                  | **Dependencias**                       |
|--------------------------------|--------------------------------------------------------------------------------------------------------------------|----------------------------------------|
| **Unitario**                   | Normalización de cada fuente, reglas del motor, seudonimización, política de reintentos                            | Ninguna: sin red, sin claves, sin base |
| **Integración con dataset**    | Grafo completo del Supervisor con el dataset controlado de TA-017 (dos proyectos con resultados calculados a mano) | Ninguna                                |
| **Integración con PostgreSQL** | Corte guardado, historial, rutas protegidas por token, validaciones                                                | DATABASE_URL con base migrada          |
| **Fuentes reales (opcional)**  | CP-10 con GitHub, Notion y Drive reales, y traza en LangSmith                                                      | Tokens y referencias en .env           |

## 3.2 Técnicas de diseño de casos

- **Caja negra por agente:** se entrega una entrada y se compara la salida con el contrato de evidencia (fuente, id_externo, autor, fecha, descripción, proyecto_id).

- **Partición de equivalencia:** tarea completa, sin responsable, sin fecha y sin ambos (Notion); commit con y sin autor (GitHub); archivo con y sin editor (Drive).

- **Valores límite:** máximo de 20 commits y 20 tareas, tarea vencida el mismo día del corte, umbrales de 7 y 14 días de R2, R3 y R4.

- **Inyección de fallos:** errores HTTP 403, 404 y 429, caída de red, token inválido y fuente colgada, simulados sin consumir la cuota real de ninguna API.

## 3.3 Datos de prueba

El dataset controlado está en backend/app/modulos/evidencias/dataset/proyecto_demo.json. Sus valores esperados se calcularon a mano en la hoja de TA-017 y la prueba CP-11 comprueba que el motor los reproduce. El corte usado en CP-12 a CP-19 es 2026-10-12T23:59:59-05:00.

## 3.4 Criterios de entrada y salida

- **Entrada:** dependencias instaladas, entorno virtual activo y, para los niveles con base o fuentes reales, las variables del archivo .env.

- **Salida:** todos los casos automatizados en verde, los casos omitidos justificados por escrito, y cualquier defecto de severidad alta corregido o declarado como bloqueo.

# 4. Entorno de pruebas

| **Elemento**                 | **Detalle**                                                                                                                                                                    |
|------------------------------|--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------|
| Sistema operativo            | Windows con PowerShell (las capturas del equipo) · el CI usa Linux en GitHub Actions                                                                                           |
| Lenguaje y librerías         | Python 3.12 o superior · FastAPI · SQLAlchemy · Alembic · LangGraph · langsmith · pytest 9.1.1                                                                                 |
| Base de datos                | PostgreSQL 16 (Neon o local), migrada con alembic upgrade head: 8 tablas más alembic_version                                                                                   |
| Servicios externos           | API de GitHub, API de Notion, Google Drive (cuenta de servicio), Gemini y LangSmith                                                                                            |
| Variables de entorno         | DATABASE_URL, GITHUB_TOKEN, NOTION_TOKEN, NOTION_DATABASE_ID, GOOGLE_SERVICE_ACCOUNT_JSON, GOOGLE_DRIVE_FOLDER_ID, GEMINI_API_KEY, LANGSMITH_API_KEY, CP10_GITHUB_REPO         |
| Configuración del Supervisor | SUPERVISION_SOURCES (dataset o real), SUPERVISION_EXPLAINER (template o gemini), SUPERVISION_SOURCE_ATTEMPTS=2, SUPERVISION_RETRY_BACKOFF_S=2, SUPERVISION_SOURCE_TIMEOUT_S=90 |

Los secretos viven solo en el archivo .env local y en los Repository secrets de GitHub. Ninguna captura de este documento debe mostrar tokens ni claves.



# 6. Resultados de la ejecución de referencia

La ejecución de referencia corrió la suite completa del repositorio con python -m pytest -v, a partir del código del repositorio, sin DATABASE_URL ni credenciales de las fuentes. Por eso los casos de PostgreSQL y de fuentes reales aparecen como omitidos en esa corrida.

| **Componente**                                     | **Aprobadas** | **Omitidas** | **Fallidas** | **Total** |
|----------------------------------------------------|---------------|--------------|--------------|-----------|
| Agentes de fuente (GitHub, Notion, Drive)          | 35            | 0            | 0            | 35        |
| Supervisor (grafo LangGraph) y CP-01 a CP-08       | 42            | 7            | 0            | 49        |
| Motor de indicadores y reglas (I1–I4, R1–R5)       | 49            | 1            | 0            | 50        |
| Explicación y privacidad (Gemini, seudonimización) | 37            | 0            | 0            | 37        |
| Estabilidad y Drive opcional                       | 21            | 2            | 0            | 23        |
| API, historial y validación (CP-09, CP-12 a CP-19) | 72            | 12           | 0            | 84        |
| **Total de los componentes de este plan**          | **256**       | **22**       | **0**        | **278**   |

Toda la suite del repositorio, incluidas las pruebas de autenticación, proyectos, seguridad y modelo de datos, dio 376 aprobadas, 22 omitidas y 1 fallida de 399.

## 6.1 Prueba fallida

La única prueba fallida es tests/test_seguridad_secretos.py · test_credenciales_excluidas_y_plantilla_versionable. No pertenece a los agentes y no es un defecto del código: la prueba llama a «git check-ignore» y falló porque la carpeta usada no era un repositorio Git (error «fatal: not a git repository»). Dentro del repositorio clonado debe pasar. La suite completa del equipo muestra el mismo error cuando se corre fuera de la carpeta con .git (ilustración siguiente).

Ilustración 18: Suite completa del equipo ejecutada fuera de la carpeta con .git: la misma prueba de secretos falla por «not a git repository»

![Suite completa del equipo ejecutada fuera de la carpeta con .git: la misma prueba de secretos falla por «not a git repository»](capturas/ilustracion-01.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consola_suite_completa.png*

## 6.2 Pruebas omitidas

| **Pruebas**                                                                                                                                     | **Cantidad** | **Motivo y cómo ejecutarlas**                                                                                                  |
|-------------------------------------------------------------------------------------------------------------------------------------------------|--------------|--------------------------------------------------------------------------------------------------------------------------------|
| PostgreSQL: test_ta022_supervision_api, test_ta018_cutoff_history, test_validacion_postgres, drive opcional, R5 guardado, guardados simultáneos | 15           | Falta DATABASE_URL. Con una base migrada (alembic upgrade head) se ejecutan y el equipo las tiene aprobadas.                   |
| CP-10 con fuentes reales (SU-13)                                                                                                                | 1            | Faltan GITHUB_TOKEN, CP10_GITHUB_REPO, NOTION_TOKEN, NOTION_DATABASE_ID, GOOGLE_SERVICE_ACCOUNT_JSON y GOOGLE_DRIVE_FOLDER_ID. |
| CP-01, CP-02, CP-04, CP-05, CP-07 y CP-08 (test_cp01_cp08)                                                                                      | 6            | Bloqueos declarados en el código; se detallan en la sección 7.                                                                 |

Ilustración 19: Resumen que el CI escribe para CP-12 a CP-19: 8 de 8 en verde

![Resumen que el CI escribe para CP-12 a CP-19: 8 de 8 en verde](capturas/ilustracion-02.png)

*Fuente: docs/sprint2/evidencias/semana10_castro/TA-049_resumen_ci.png*

Ilustración 20: Regresión de la suite completa del repositorio

![Regresión de la suite completa del repositorio](capturas/ilustracion-03.png)

*Fuente: docs/sprint2/evidencias/semana10_castro/regresion_suite_completa.png*

*Fuente: ejecución propia del equipo*

# 7. Casos bloqueados y limitaciones conocidas

Estos casos del plan TA-003 se omiten a propósito en test_cp01_cp08.py. El mensaje de omisión del código indica la causa y se debe revisar antes de la entrega, porque una funcionalidad pudo completarse después.

| **Caso**  | **Qué falta**                                                      | **Motivo registrado en la prueba**                                                                                            |
|-----------|--------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------------------|
| **CP-01** | Pull requests e issues en el dataset                               | El dataset solo contiene commits; los PR y los issues se verifican contra la API real (docs/sprint1/pruebas-github-por-caso). |
| **CP-02** | Reintento programado tras el límite de la API                      | El código registra reintento_en_segundos pero no programa la ejecución futura.                                                |
| **CP-04** | Clasificación de entregables: existente, faltante o desactualizado | Falta la lista de entregables esperados y el umbral de vigencia.                                                              |
| **CP-05** | API consolidada por equipo y semana                                | La consolidación se verifica con el grafo; no existe la API consolidada por semana.                                           |
| **CP-07** | Semáforo verde, amarillo y rojo                                    | Hoy solo existen las alertas R1–R5; faltan los umbrales aprobados del semáforo.                                               |
| **CP-08** | Rol estudiante y control de acceso por rol                         | El servidor usa un docente temporal y no hay rol de estudiante. El aislamiento entre docentes (404) sí se prueba.             |

Ilustración 22: Casos CP-01 a CP-08: 17 aprobados y 6 omitidos con su motivo

![Casos CP-01 a CP-08: 17 aprobados y 6 omitidos con su motivo](capturas/ilustracion-04.png)

*Fuente: docs/sprint2/evidencias/semana11_castro/consolas/pytest_CP-01_a_CP-08_heredados.png*

# 8. Trazabilidad

| **Caso del plan**    | **Historia o tarea**                                    | **Casos de esta guía**      |
|----------------------|---------------------------------------------------------|-----------------------------|
| CP-01, CP-02         | HU-001 · GitHub y límite de API                         | GH-01 a GH-08, ES-02, ES-03 |
| CP-03                | HU-002 · Gestor de tareas Notion                        | NO-01 a NO-12               |
| CP-04                | HU-003 · Documentación en Drive                         | DR-01 a DR-09               |
| CP-05, CP-10         | HU-004 · Consolidación y Supervisor (TA-015, TA-037)    | SU-01 a SU-13               |
| CP-06, CP-11         | HU-005 · Avance y pendientes; indicadores (TA-019)      | MO-01 a MO-07               |
| CP-07, CP-12 a CP-15 | HU-006 · Retrasos y alertas R1–R4 (TA-023)              | MO-08 a MO-14               |
| R5                   | Coherencia de commits                                   | MO-15, MO-16                |
| CP-16, CP-19         | Privacidad y respaldo de Gemini (TA-023, TA-046)        | EX-01 a EX-09               |
| CP-18, RN-002        | Estabilidad con fuentes reales (TA-030)                 | ES-01 a ES-07, GH-08, NO-10 |
| CP-09, CP-17         | Historial, rutas (TA-018, TA-022) y validación (HU-008) | VA-01 a VA-07               |

# 9. Evidencia por completar

Las capturas de las ilustraciones 1, 7, 15 y 21 se complementan con las salidas de consola de [`evidencia-complementaria/`](evidencia-complementaria/README.md).

# 10. Criterios de aceptación y conclusiones

- Los agentes GitHub, Notion y Drive cumplen su contrato: normalizan al esquema común, respetan sus máximos y devuelven errores controlados en lugar de excepciones.

- El Supervisor consolida las tres fuentes sin duplicar evidencias ni mezclar proyectos, descarta lo posterior al corte y mantiene el resto de las fuentes cuando una falla.

- El motor reproduce los valores calculados a mano en la hoja de TA-017 (CP-11) y genera una alerta por cada regla R1–R4 con su evidencia de origen.

- Ningún nombre real llega a Gemini (CP-16) y un error 429 activa la plantilla de respaldo en todas las alertas (CP-19).

- Los casos de PostgreSQL y de fuentes reales requieren credenciales; sus resultados dependen de las capturas del equipo.

- Los casos CP-01, CP-02, CP-04, CP-05, CP-07 y CP-08 siguen parciales o bloqueados y deben declararse así en la entrega.

La aceptación del producto exige ejecutar todos los casos, resolver los defectos de prioridad alta y dejar explícitos los bloqueos. Un CI en verde no equivale a esa aceptación.

# Anexo A. Guía rápida de ejecución

Desde la raíz del repositorio clonado, en PowerShell:

> cd backend
>
> python -m venv .venv
>
> .venv\Scripts\Activate.ps1
>
> pip install -r requirements-agentes.txt
>
> cd ..

Pruebas de los agentes de fuente:

> python -m pytest tests/test_agente_github.py tests/test_agente_notion.py tests/test_agente_drive.py -v

Supervisor y motor:

> python -m pytest tests/integration/test_supervisor_graph.py tests/integration/test_grafo_supervision.py -v
>
> python -m pytest tests/unit/test_motor_indicadores.py tests/unit/test_motor_reglas.py -v

CP-12 a CP-19 con resumen en tabla:

> python -m pytest tests/integration/test_cp12_cp19.py -v --junitxml=test-results/cp12-cp19.xml
>
> python tests/resumen_cp.py test-results/cp12-cp19.xml

Pruebas con PostgreSQL (definir DATABASE_URL en .env y migrar antes):

> cd backend
>
> alembic upgrade head
>
> cd ..
>
> python -m pytest tests/integration/test_ta022_supervision_api.py tests/integration/test_ta018_cutoff_history.py -v

![captura](capturas/ilustracion-05.png)

Demostración del Supervisor por consola (dataset, proyecto 2):

> python backend/scripts/run_supervisor.py --source dataset --project 2 --explainer template
>
> python backend/scripts/run_supervisor.py --source dataset --project 2 --explainer gemini-429
>
> python backend/scripts/run_supervisor.py --source dataset --project 2 --fail notion
>
> ![captura](capturas/ilustracion-06.png)
>
> ![captura](capturas/ilustracion-07.png)
>
> ![captura](capturas/ilustracion-08.png)
