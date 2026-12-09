# AG-03 — Agente Drive

**Tipo:** Plan de pruebas de agentes · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

Casos de prueba del componente **Agente Drive**. Cada fila es un caso con su prueba automatizada; el estado sale de la ejecución de referencia (sección 6 del plan, ver [`../README.md`](../README.md)). Un asterisco (*) indica que el caso necesita DATABASE_URL: se omite sin base de datos y el equipo lo ejecutó con PostgreSQL.

## 2. Datos técnicos

- Herramienta: pytest 9.1.1, suite automatizada del repositorio, sin red ni claves (clientes externos simulados).
- Datos: dataset controlado TA-017 (proyecto 1 «activo» y proyecto 2 «estancado»; corte 12/10/2026 23:59:59, hora de Lima).
- Entorno completo, técnicas y criterios: [`../README.md`](../README.md) (secciones 3 y 4).

## 3. Salidas

| **ID**    | **Caso / condición de entrada**          | **Resultado esperado**                      | **Prueba (archivo · función)**                                                     | **Estado**     |
|-----------|------------------------------------------|---------------------------------------------|------------------------------------------------------------------------------------|----------------|
| **DR-01** | Archivo de Drive con todos sus campos    | Se mapea al esquema común                   | test_agente_drive.py · test_normalizar_archivo_mapea_los_campos                    | **Aprobado**   |
| **DR-02** | Archivo sin editor                       | El autor queda como «desconocido»           | test_agente_drive.py · test_normalizar_archivo_usa_desconocido_si_falta_el_editor  | **Aprobado**   |
| **DR-03** | Carpeta con 10 archivos                  | El agente devuelve los 10 archivos          | test_agente_drive.py · test_agente_drive_devuelve_los_10_archivos                  | **Aprobado**   |
| **DR-04** | La API de Drive falla                    | Devuelve un error controlado                | test_agente_drive.py · test_agente_drive_devuelve_error_si_la_api_falla            | **Aprobado**   |
| **DR-05** | Proyecto sin carpeta de Drive registrada | La fuente queda «no_configurada», sin error | test_drive_opcional.py · test_sin_drive_la_fuente_queda_no_configurada_y_sin_error | **Aprobado**   |
| **DR-06** | Proyecto sin Drive                       | No se emite R4 ni alertas de Drive          | test_drive_opcional.py · test_sin_drive_no_hay_alerta_r4_ni_alertas_de_drive       | **Aprobado**   |
| **DR-07** | Proyecto sin Drive                       | Los indicadores de tareas I1–I3 no cambian  | test_drive_opcional.py · test_sin_drive_los_indicadores_de_tareas_no_cambian       | **Aprobado**   |
| **DR-08** | Consolidado de un proyecto sin Drive     | Informa Drive como «no_configurada»         | test_drive_opcional.py · test_consolidado_informa_drive_no_configurada             | **Aprobado**   |
| **DR-09** | Corte de un proyecto sin Drive           | Se guarda y se consulta en PostgreSQL       | test_drive_opcional.py · test_corte_sin_drive_se_guarda_y_se_consulta              | **Aprobado\*** |

Ilustración 3: Panel de un proyecto sin Drive: la fuente figura como «No configurada» y I1–I4 se calculan con GitHub y Notion

![Panel de un proyecto sin Drive: la fuente figura como «No configurada» y I1–I4 se calculan con GitHub y Notion](capturas/ilustracion-01.png)

*Fuente: docs/sprint2/evidencias/semana12/drive_opcional_01_dashboard.png*

## 4. Código de prueba

- [`test_agente_drive.py`](codigo/test_agente_drive.py) (original: `tests/test_agente_drive.py`)
- [`test_drive_opcional.py`](codigo/test_drive_opcional.py) (original: `tests/integration/test_drive_opcional.py`)

## 5. Resultado

**9 aprobados de 9 casos.**
