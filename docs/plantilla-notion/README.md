# Plantilla del Backlog en Notion

El docente usa la misma página de Notion para todos los grupos del curso. De esa página, el
sistema solo lee la base **Backlog** (las tareas del equipo). Las demás bases (Team Scrum,
Ceremonias, Acuerdos, Notas y Estado del Arte) no se consultan.

Este documento explica qué columnas lee el Agente Notion, con qué nombres y tipos, y qué hay
que revisar para que cualquier grupo pueda registrar su Backlog en la aplicación.

## 1. Columnas que lee el sistema

| Dato | Nombres que se reconocen (sin importar mayúsculas ni tildes) | Tipo en Notion | Si falta o tiene otro tipo |
|---|---|---|---|
| Tarea | La columna de título, con cualquier nombre (en la plantilla: **Tareas**) | Título | — |
| Responsable | Responsable, Responsables, Asignado, Asignados, Encargado, Assignee, Owner, Person | **Persona** | Si no hay persona, se usa como respaldo una columna de **selección** o **texto** cuyo nombre empiece por «Responsable» (por ejemplo, «Responsable (texto)»). Si tampoco existe, la tarea queda sin responsable |
| Estado | Status, Estado, Estatus, State | **Selección** o **Estado** | La tarea queda sin estado y baja I1 e I2 |
| Fecha límite | Fecha límite, **Fecha Fin**, Fecha de entrega, Vencimiento, Fecha, Due, Deadline, End date, Date | **Fecha** | Si no hay ninguna con esos nombres, se usa la primera columna de tipo Fecha **que no sea de inicio** («Fecha Inicio», «Start»…). Sin fecha límite la tarea no cuenta para I3 ni genera R1 |

La fecha de última edición de cada tarea la entrega Notion y se usa para R2 (tarea en curso sin
cambios por más de 7 días).

Columnas de la plantilla del docente que **no se usan**: ID, Fecha Inicio, N° Fase, Fase, SP,
Criterios de aceptación y Lugar. Pueden quedarse en la base sin afectar nada.

## 2. Estados equivalentes

| Estado en Notion | Estado en el sistema |
|---|---|
| Terminado, Closed, Listo, Done, Completed, Completado, Hecho, Finalizado, Cerrado | Listo |
| En Proceso, En curso, In progress, En revisión, In review, Doing | En curso |
| Sin Empezar, Not started, Por hacer, To-do, Pendiente, Backlog, Nuevo | Sin empezar |
| Vacío o cualquier otro valor | Sin estado |

## 3. Errores frecuentes y su efecto

| Error en la base | Efecto en la aplicación |
|---|---|
| Responsable como selección o texto, sin columna de tipo Persona | Se lee la selección como respaldo; conviene usar Persona para que el nombre coincida con el usuario de Notion |
| Fechas guardadas como selección o texto («2 de octubre de 2026») | No hay fecha límite: I3 queda en 0 y no aparece R1 aunque la tarea esté atrasada |
| Todas las tareas en «Pendiente» aunque ya estén hechas | I1 = 0 % e I2 = 100 % |
| Tareas sin Status | No cuentan como terminadas ni como pendientes en I1 e I2 |
| Tareas «Sin Empezar» sin Fecha Fin | El sistema no puede avisar si se atrasan |

## 4. Conectar la base a la aplicación

1. En el formulario del proyecto, campo «Notion del proyecto», se pega el enlace de la base o el
   de la página del grupo que la contiene. Con **«Verificar acceso»** se ve la base encontrada,
   las columnas que se usarán y lo que le falta.
2. La página o la base tiene que estar conectada a una integración que el backend conozca: en
   Notion, menú **…** → **Conexiones** → agregar la integración.
3. Para el espacio del docente basta **una** integración conectada a la página del curso; su token
   se registra una vez en Render, en `NOTION_TOKENS`, como `{"docente": "token"}`. El sistema prueba
   los tokens en orden y usa el que vea el enlace. Ver `docs/sprint2/Conectar_fuentes_de_otro_equipo.md`.

## 5. Archivos de esta carpeta

| Archivo | Contenido |
|---|---|
| `backlog_plantilla.csv` | Solo los encabezados de la plantilla del docente, en el mismo orden. Se puede importar en Notion (**Importar → CSV**); después hay que cambiar el tipo de Responsable a Persona, Status a Selección (Sin Empezar, En Proceso, Terminado, Closed) y Fecha Inicio y Fecha Fin a Fecha |
| `backlog_g12.csv` | Backlog del G12 tal como está en la página del docente al 02/12/2026 (lo vacío queda vacío) |
| `pendientes_g12.md` | Datos que el equipo debe completar o corregir a mano en Notion |

## 6. Base que usa la aplicación para el G12

La aplicación lee la **Backlog Demo** de «Base Demo - Taller 1», en el espacio del equipo, que es
la base conectada a la integración del backend. El 02/12/2026 se ajustó a la estructura de la
plantilla del docente sin cambiar su enlace:

- Se agregaron **Responsable** (Persona), **Fecha Inicio** y **Fecha Fin** (Fecha).
- Las columnas anteriores se conservan como «Responsable (texto)», «Fecha inicio (texto)» y
  «Fecha fin (texto)».
- **Status** tiene las opciones del docente; cada tarea tomó el estado, las fechas y los SP de la
  base del docente.

## 7. Avance por integrante (pestaña «Integrantes»)

Usa la evidencia guardada en la última supervisión y los integrantes registrados en el proyecto:

| Dato | Cálculo |
|---|---|
| Avance de sus tareas | Tareas en «Listo» / tareas que tiene asignadas en Notion |
| Participación | Tareas, commits y documentos suyos / total del equipo (una tarea con dos responsables cuenta para ambos) |
| Resumen | Todas sus tareas (con estado, fecha límite y si está vencida), commits y documentos |

Los nombres de GitHub, Notion y Drive se unen solo cuando coinciden (todas las palabras del
nombre más corto están en el más largo, sin importar mayúsculas ni tildes; un apellido solo se
une si identifica a una sola persona). Un usuario de GitHub con otro nombre aparece en su propia
fila: no se adivina a quién corresponde.
