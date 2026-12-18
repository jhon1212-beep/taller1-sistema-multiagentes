# Informe de pruebas de funcionalidad — Grupo 12 (28/11/2026)

**Alcance:** CP-01 a CP-19. **Responsable:** Jhon Xavier Chavez Canaquiri.

> **Plan por caso de uso (18/12/2026):** la misma funcionalidad, presentada con la plantilla del curso en 60 casos paso a paso, ejecutados en la interfaz y la API: [plan_pruebas/](plan_pruebas/README.md) (60 de 60 en PASE).

## Escenarios

| ID | Escenario | Verificaciones | Estado | Carpeta |
| --- | --- | --- | --- | --- |
| FUN-01 | Agente GitHub, lectura de actividad (CP-01 y CP-02) | 14 | 13 aprobados, 1 bloqueados de 14 verificaciones | [FUN-01-agente-github](FUN-01-agente-github/) |
| FUN-02 | Agente Notion, tareas con campos faltantes (CP-03) | 4 | 4 aprobados de 4 verificaciones | [FUN-02-agente-notion](FUN-02-agente-notion/) |
| FUN-03 | Agente Drive, documentación del proyecto (CP-04) | 4 | 3 aprobados, 1 bloqueados de 4 verificaciones | [FUN-03-agente-drive](FUN-03-agente-drive/) |
| FUN-04 | Supervisor y consolidación de las tres fuentes (CP-05 y CP-10) | 7 | 6 aprobados, 1 bloqueados de 7 verificaciones | [FUN-04-supervisor-consolidacion](FUN-04-supervisor-consolidacion/) |
| FUN-05 | Indicadores I1–I4 y avance (CP-06, CP-09 y CP-11) | 4 | 4 aprobados de 4 verificaciones | [FUN-05-indicadores-i1-i4](FUN-05-indicadores-i1-i4/) |
| FUN-06 | Alertas R1–R4 con su evidencia (CP-07 y CP-12 a CP-15) | 6 | 5 aprobados, 1 bloqueados de 6 verificaciones | [FUN-06-alertas-r1-r4](FUN-06-alertas-r1-r4/) |
| FUN-07 | Explicaciones con Gemini y privacidad (CP-16 y CP-19) | 2 | 2 aprobados de 2 verificaciones | [FUN-07-explicaciones-gemini-privacidad](FUN-07-explicaciones-gemini-privacidad/) |
| FUN-08 | Fuente caída (CP-18 y RN-002) | 2 | 2 aprobados de 2 verificaciones | [FUN-08-fuente-caida](FUN-08-fuente-caida/) |
| FUN-09 | Validación funcional PASS y FAIL (CP-17) | 3 | 3 aprobados de 3 verificaciones | [FUN-09-validacion-pass-fail](FUN-09-validacion-pass-fail/) |
| FUN-10 | Acceso y aislamiento por docente (CP-08) | 4 | 4 aprobados de 4 verificaciones | [FUN-10-acceso-aislamiento-docentes](FUN-10-acceso-aislamiento-docentes/) |
| FUN-11 | Pantalla conectada a la API | 6 | 6 aprobados de 6 verificaciones | [FUN-11-pantalla-conectada-api](FUN-11-pantalla-conectada-api/) |

---

# 1. Introducción y objetivo

Este informe documenta las pruebas de funcionalidad del sistema de supervisión de proyectos académicos. El sistema usa agentes que extraen la evidencia de GitHub, Notion y Google Drive, calcula los indicadores I1–I4, genera las alertas R1–R4 con una explicación y las muestra al docente. Se comprueba que cada función responde como se espera ante entradas válidas, entradas incompletas y fallos de las fuentes externas.

**Objetivos de la prueba**

- Verificar la lectura de evidencia de los agentes GitHub, Notion y Drive.

- Verificar el consolidado del Supervisor, los indicadores I1–I4 y las alertas R1–R4 con su evidencia de origen.

- Verificar el comportamiento ante fallos: límite de la API de GitHub, fuente caída y error 429 de Gemini.

- Verificar el acceso por docente, el aislamiento entre docentes y la validación funcional PASS/FAIL.

- Dejar evidencia trazable: cada captura indica el archivo del repositorio del que proviene.

# 2. Alcance y método de prueba

Se combinaron cuatro tipos de prueba. Los datos controlados permiten repetir el resultado; las pruebas con servicios reales confirman la conexión.

| **Tipo de prueba**                                                       | **Herramienta**                                                                                                | **Qué comprueba**                                  |
|--------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------|----------------------------------------------------|
| Integración automatizada (caja negra sobre el grafo de agentes y la API) | pytest con el dataset controlado TA-017, sin red ni claves                                                     | CP-01 a CP-19 con entradas y resultados conocidos  |
| Servicios reales                                                         | API REST de GitHub (2 de octubre de 2026) y corrida del Supervisor con GitHub, Notion, Drive y Gemini (TA-030) | Que los agentes lean datos reales y los normalicen |
| Pantalla conectada a la API                                              | Frontend React en el navegador; Playwright (18 pruebas de demostración y 5 contra la API)                      | Que la pantalla muestre lo que entrega la API      |
| Regresión completa                                                       | pytest sobre todo el repositorio (TA-052)                                                                      | Que los cambios no rompan lo ya aprobado           |

**Técnicas aplicadas.** Partición de equivalencia (campos completos o faltantes, fuentes disponibles o caídas), valores límite (umbrales de las alertas y día del corte) y tabla de decisión (Gemini disponible o error 429).

**Estados de un caso.** Aprobado: se cumple todo el resultado esperado. Parcial: se cumple lo implementado y queda una parte pendiente declarada. Bloqueado: la parte pendiente depende de algo aún no construido. No aplica: el caso no corresponde al alcance del sistema.

Un resultado verde de pytest no equivale a la aceptación completa de un caso: los pendientes se declaran de forma explícita en la sección 5 y en la sección 6.

# 3. Entorno de pruebas

| **Componente**                 | **Detalle**                                                                             |
|--------------------------------|-----------------------------------------------------------------------------------------|
| **Backend**                    | Python 3.12, FastAPI, SQLAlchemy y Alembic                                              |
| **Base de datos**              | PostgreSQL 16 (Neon). Ocho tablas del modelo más la tabla de control de migraciones     |
| **Agentes**                    | Supervisor con LangGraph y agentes GitHub, Notion y Drive; Agente de Validación         |
| **Trazas**                     | LangSmith (proyecto grupo8-sp001)                                                       |
| **Explicaciones**              | Gemini, con respaldo por plantilla ante error 429                                       |
| **Frontend**                   | React con Vite, desplegado en Vercel                                                    |
| **Herramientas de prueba**     | pytest, Playwright, Windows con PowerShell                                              |
| **Datos controlados (TA-017)** | Proyecto 1 «activo» y proyecto 2 «estancado». Corte: 12/10/2026 23:59:59 (hora de Lima) |

# 4. Resumen de resultados

De los 19 casos, 14 quedaron aprobados y 5 parciales. Los parciales cumplen lo implementado y tienen una parte pendiente declarada (sección 6). Ningún caso terminó con una falla sin explicar.

| **Caso** | **Funcionalidad**                       | **Agente o módulo**       | **Estado**   | **Observación**                                       |
|----------|-----------------------------------------|---------------------------|--------------|-------------------------------------------------------|
| CP-01    | Lectura de actividad de GitHub          | Agente GitHub             | **Aprobado** | PR e issues verificados con la API real               |
| CP-02    | Límite de la API de GitHub              | Agente GitHub             | **Parcial**  | Reintento programado pendiente                        |
| CP-03    | Tareas de Notion con campos faltantes   | Agente Notion             | **Aprobado** | —                                                     |
| CP-04    | Documentos de Drive                     | Agente Drive              | **Parcial**  | Falta clasificar existente, faltante y desactualizado |
| CP-05    | Consolidado por equipo y semana         | Supervisor                | **Parcial**  | No existe la API por semana; se consolida por corte   |
| CP-06    | Avance de tareas (25 % a 50 %)          | Motor de indicadores      | **Aprobado** | —                                                     |
| CP-07    | Reglas con evidencia y umbrales         | Motor de reglas           | **Parcial**  | Semáforo verde, amarillo y rojo no implementado       |
| CP-08    | Acceso y aislamiento                    | Autenticación y proyectos | **Parcial**  | Rol estudiante no existe por alcance                  |
| CP-09    | Consulta de cortes e historial por API  | API de supervisión        | **Aprobado** | 11 pruebas contra PostgreSQL                          |
| CP-10    | Tres agentes con un consolidado         | Supervisor                | **Aprobado** | Dataset y fuentes reales                              |
| CP-11    | Motor coincide con la hoja de cálculo   | Motor de indicadores      | **Aprobado** | 7 pruebas                                             |
| CP-12    | R1: tarea vencida                       | Motor de reglas           | **Aprobado** | Con su evidencia                                      |
| CP-13    | R2: tarea en curso sin ediciones        | Motor de reglas           | **Aprobado** | Con su evidencia                                      |
| CP-14    | R3: repositorio sin commits             | Motor de reglas           | **Aprobado** | Con su evidencia                                      |
| CP-15    | R4: carpeta de Drive sin cambios        | Motor de reglas           | **Aprobado** | Con su evidencia                                      |
| CP-16    | Prompt de Gemini sin nombres reales     | Seudonimizador            | **Aprobado** | —                                                     |
| CP-17    | Validación funcional PASS y FAIL        | Agente de Validación      | **Aprobado** | Registrada y consultable                              |
| CP-18    | Fuente caída sin alertas de inactividad | Supervisor                | **Aprobado** | —                                                     |
| CP-19    | Error 429 de Gemini con plantilla       | Explicaciones             | **Aprobado** | Cada alerta queda marcada                             |

**Regresión completa (TA-052).** 377 pruebas aprobadas, 22 omitidas y ninguna fallida. Las 22 omitidas son las que necesitan DATABASE_URL, claves o conectores que no estaban configurados en esa ejecución. Playwright en modo demostración: 18 de 18 aprobadas.

![Regresión completa del repositorio (377 aprobadas, 22 omitidas).](capturas/figura-01.png)

**Figura 1.** Regresión completa del repositorio (377 aprobadas, 22 omitidas).

*Fuente: docs/sprint2/evidencias/TA-052/captura_pytest.png*

![Playwright en modo demostración: 18 de 18 pruebas aprobadas.](capturas/figura-02.png)

**Figura 2.** Playwright en modo demostración: 18 de 18 pruebas aprobadas.

*Fuente: docs/sprint2/evidencias/TA-052/captura_playwright_demo.png*



# 6. Hallazgos y pendientes

Los casos parciales o bloqueados no son fallas de lo ya construido. Son funciones previstas en el plan de pruebas (TA-003) que aún no existen o que quedaron fuera del alcance.

| **N.°** | **Hallazgo**                                                                                                                                           | **Caso**     | **Prioridad (TA-003)** | **Acción propuesta**                                     |
|---------|--------------------------------------------------------------------------------------------------------------------------------------------------------|--------------|------------------------|----------------------------------------------------------|
| 1       | El código registra reintento_en_segundos tras el límite de la API, pero no programa la ejecución futura.                                               | CP-02        | Alta                   | Implementar el reintento o declararlo fuera de alcance   |
| 2       | No se clasifican los entregables como existentes, faltantes o desactualizados.                                                                         | CP-04        | Media                  | Definir la lista de entregables y el umbral de vigencia  |
| 3       | No existe la API consolidada por equipo y semana; se consolida por corte.                                                                              | CP-05        | Alta                   | Documentar el corte como unidad de consulta              |
| 4       | No hay semáforo verde, amarillo y rojo; solo alertas R1–R4.                                                                                            | CP-07        | Alta                   | Aprobar umbrales o ajustar el plan                       |
| 5       | No existe el rol de estudiante porque el sistema es solo para el docente.                                                                              | CP-08        | Alta                   | Marcar la parte como «No aplica» en el plan              |
| 6       | CP-16 y CP-18 no tenían definición escrita en el plan original y se asignaron según TA-023. Además, algunos nombres de prueba repiten el número CP-16. | CP-16, CP-18 | —                      | Confirmar la definición con el equipo y renumerar        |
| 7       | 22 pruebas se omiten sin DATABASE_URL, claves o conectores. Las capturas del Sprint 2 muestran su ejecución contra PostgreSQL.                         | CP-09, CP-10 | —                      | Ejecutarlas con el .env completo antes de la entrega     |
| 8       | TA-030 está titulado «3 ejecuciones con fuentes reales», pero solo una está registrada.                                                                | CP-10        | —                      | Registrar las otras dos ejecuciones o corregir el título |

# 7. Conclusiones

- Los tres agentes leen y normalizan la evidencia de GitHub, Notion y Drive, tanto con datos controlados como con servicios reales.

- El Supervisor consolida las tres fuentes sin duplicados, aplica el corte y continúa cuando una fuente falla.

- Las alertas R1–R4 se generan con su explicación y su evidencia de origen, y el sistema usa la plantilla cuando Gemini responde 429.

- El acceso queda aislado por docente y la validación funcional registra los resultados PASS y FAIL.

- De los 19 casos, 14 están aprobados y 5 son parciales por funciones que aún no existen. La regresión completa no tiene pruebas fallidas.

- Antes de la entrega conviene resolver o declarar fuera de alcance los hallazgos 1 a 5 y ejecutar las pruebas omitidas con el entorno completo.

# Anexo A. Cómo reproducir las pruebas

Desde la raíz del repositorio, con el entorno virtual del backend activo:

python -m pytest -q -rs

python -m pytest tests/integration/test_cp01_cp08.py -v -rs

python -m pytest tests/integration/test_cp12_cp19.py -v --junitxml=test-results/cp12-cp19.xml

python tests/resumen_cp.py test-results/cp12-cp19.xml

![captura](capturas/figura-01.png)

![captura](capturas/figura-02.png)

![captura](capturas/figura-03.png)

![captura](capturas/figura-04.png)

Pruebas de pantalla, desde la carpeta frontend:

npx playwright test

npx playwright test -c playwright.api.config.js

![captura](capturas/figura-05.png)

![captura](capturas/figura-06.png)

![captura](capturas/figura-07.png)

Las pruebas que dependen de la base necesitan DATABASE_URL en el archivo .env. Las de fuentes reales necesitan además GITHUB_TOKEN, NOTION_TOKEN, NOTION_DATABASE_ID, GOOGLE_SERVICE_ACCOUNT_JSON y GOOGLE_DRIVE_FOLDER_ID. Los secretos nunca se incluyen en las evidencias.
