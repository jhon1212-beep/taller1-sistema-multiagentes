# FUN-03 — Agente Drive, documentación del proyecto (CP-04)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** Carpeta de Drive con documentos; proyecto sin carpeta de Drive configurada

**Entorno:** El agente lista los documentos con nombre, autor, fecha de modificación y tipo

## 2. Datos técnicos

**Módulos:** agente_drive.py, adaptadores/drive

**Método:** Partición de equivalencia: proyecto con Drive y proyecto sin Drive (fuente opcional)

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                      | **Resultado esperado**                                                 | **Resultado obtenido**                                         | **Estado**    |
|----------|----------------------------------------------|------------------------------------------------------------------------|----------------------------------------------------------------|---------------|
| CP-04    | Carpeta con documentos                       | Cada documento con fecha y tipo                                        | Los documentos salen con fecha y tipo                          | **Aprobado**  |
| CP-04    | Lista de entregables con umbral de vigencia  | Cada entregable se clasifica como existente, faltante o desactualizado | La clasificación no está implementada                          | **Bloqueado** |
| HU-003   | Proyecto sin Drive                           | La pestaña indica que no está configurada, sin error                   | Se muestra «No configurada» y el proyecto sigue funcionando    | **Aprobado**  |
| TA-039   | Documentos en pantalla frente a API y origen | Las tres listas coinciden                                              | 10 documentos en pantalla, en la API y en el origen: coinciden | **Aprobado**  |

![Pestaña Google Drive con 10 documentos.](capturas/figura-01.png)

**Figura 9.** Pestaña Google Drive con 10 documentos.

*Fuente: docs/sprint2/evidencias/semana10/TA-039_07_documentos_drive.png*

![Proyecto sin Drive: la pestaña lo indica sin error.](capturas/figura-02.png)

**Figura 10.** Proyecto sin Drive: la pestaña lo indica sin error.

*Fuente: docs/sprint2/evidencias/semana12/drive_opcional_02_pestana_drive.png*

## 4. Código de prueba

- [`test_agente_drive.py`](codigo/test_agente_drive.py) (original: `tests/test_agente_drive.py`)

## 5. Resultado

**3 aprobados, 1 bloqueados de 4 verificaciones.**
