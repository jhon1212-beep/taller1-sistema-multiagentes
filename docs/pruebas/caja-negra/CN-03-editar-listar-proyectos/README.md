# CN-03 — Edición, desactivación y listado de proyectos (HU-002)

**Tipo:** Pruebas de caja negra · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Qué se prueba:** Edición, desactivación y listado de proyectos registrados (HU-002).

**Entorno:** En «Mis proyectos» cada proyecto tiene los botones «Ver proyecto», «Editar» y «Desactivar» (o «Reactivar» si está inactivo), y un filtro «Mostrar» con las opciones «Proyectos activos» y «Todos los proyectos». La edición usa el mismo formulario del registro.

**Condiciones iniciales / casos:**

1.  Se editó el nombre de un proyecto y se guardó

2.  Se editó un proyecto, se borró el nombre y se pulsó guardar

3.  Con el nombre borrado, se pulsó «Limpiar cambios»

4.  Se cambió el curso y se pulsó «Volver a Mis proyectos» sin guardar

5.  Se editó un proyecto, se borró la carpeta de Drive y se guardó

6.  Se registró un proyecto con el mismo nombre que otro ya existente

7.  Se registró un proyecto con una dirección que no es de GitHub (https://www.google.com) en el campo de GitHub

8.  Se pulsó «Desactivar» en un proyecto activo

9.  Se eligió «Todos los proyectos» en el filtro Mostrar

10. Se pulsó «Reactivar» en el proyecto desactivado

## 2. Datos técnicos

### Parámetros

- Botones Editar, Desactivar y Reactivar de cada proyecto

- Formulario de edición con los botones Guardar proyecto, Limpiar cambios y Volver a Mis proyectos

- Filtro Mostrar

### Respuesta de otros módulos

Se llama al módulo de proyectos del backend: PUT /proyectos/{id} para editar y PATCH /proyectos/{id}/desactivar y PATCH /proyectos/{id}/reactivar para desactivar y reactivar.

### Método de Prueba

Se usó la prueba de transición de estados del proyecto (activo, editado, desactivado) y la partición de equivalencia en los datos editados. Cada acción se comprobó en pantalla y en la tabla proyecto de PostgreSQL.

### Módulos

Para esta prueba se usó la pantalla «Mis proyectos» (Proyectos.jsx), el formulario (Formulario.jsx), el control de estado de la aplicación (App.jsx) y el módulo de proyectos del backend, con las tablas proyecto y fuente.

### Hardware y Software

Para la realización de la prueba se ejecutó el sistema completo en un entorno local de pruebas: un equipo de pruebas con Linux (2 núcleos), distinto de las laptops de desarrollo del equipo, la base de datos PostgreSQL 16.15, el backend en Python 3.13.18 con FastAPI (http://localhost:8000) y el frontend con Node 22.23.4 y Vite (http://localhost:5173), sobre la versión de la rama main del repositorio del 27/11/2026, que ya incluye las correcciones. Las pruebas se ejecutaron por primera vez el 27/11/2026 sobre la versión anterior de la rama main; los errores y observaciones encontrados ese día se corrigieron ese mismo día y todos los escenarios se volvieron a ejecutar el 28/11/2026. En cada escenario se deja anotado el resultado original del 27/11/2026 y el resultado de la nueva ejecución.

Navegador usado: Google Chrome 153.0.8010.12, ventana de 1366 × 768 píxeles, zona horaria America/Lima.

No se usaron servicios de pago ni credenciales reales de GitHub, Notion o Google Drive.

### Procedimientos o herramientas necesarios

Para la ejecución de esta prueba se usaron los proyectos registrados en el escenario 2. Para cada caso se pulsó el botón indicado, se registró el aviso que mostró la aplicación y luego se consultaron las tablas proyecto y fuente en PostgreSQL.

Para que las entradas fueran exactamente las mismas en cada caso, se escribieron con un script de Playwright que abre Chrome, escribe en los campos y pulsa los botones igual que un usuario. Las capturas son de esa ejecución real.

### Dependencias o relación con otros casos de prueba

Requiere los escenarios 1 y 2: sesión iniciada y proyectos registrados.

Para las acciones bloqueadas de los escenarios 4 y 5 se registró por la API un proyecto aparte («Proyecto URL ajena (desactivado CN)») y se desactivó, porque el del caso 8 se reactivó en el caso 10.

## 3. Salidas

Para el **caso 1**, la aplicación **permite** el cambio, **muestra** «Proyecto guardado en el servidor.» y la tarjeta aparece con el nombre nuevo. Con la entrada **2** **no permite** guardar y **muestra** «El nombre del proyecto es obligatorio.».

Con la entrada **3**, «Limpiar cambios» devuelve el nombre guardado y **quita** el mensaje de error. **Corregido:** el 27/11/2026 el mensaje «El nombre del proyecto es obligatorio.» seguía visible aunque el campo ya estaba lleno; se corrigió el 27/11/2026. Con la entrada **4** el curso **no cambia**: en PostgreSQL sigue «Taller Integrador I». Con la entrada **5** **permite** guardar y en la base el proyecto queda solo con las fuentes GitHub y Notion.

Con la entrada **6** la aplicación **permite** registrar un segundo proyecto con el mismo nombre; no hay control de nombres duplicados (observación).

Con la entrada **7** la aplicación **no permite** guardar y **muestra** «Cada fuente debe ser un enlace de su servicio: github.com/usuario/repositorio, una página de Notion y una carpeta de drive.google.com.». **Corregido:** el 27/11/2026 este caso fue un **error**: la aplicación guardó https://www.google.com como repositorio de GitHub porque solo comprobaba que fuera http o https. La corrección agregó la comprobación del dominio de cada fuente.

Con la entrada **8** **muestra** «Proyecto desactivado en el servidor.» y el proyecto sale de la lista de activos. Con la entrada **9** vuelve a aparecer con la etiqueta «Inactivo» y el botón «Reactivar». Para finalizar, con la entrada **10** **permite** reactivarlo y **muestra** «Proyecto reactivado en el servidor.»; en PostgreSQL el proyecto vuelve a tener activo = verdadero. **Corregido:** el 27/11/2026 la aplicación mostraba «El servidor todavía no permite reactivar un proyecto.» porque la función no existía en el backend; la corrección agregó PATCH /proyectos/{id}/reactivar.

**Capturas de la ejecución:**

Ilustración 11: Edición con el nombre vacío (caso 2)

![captura 1](capturas/captura-01.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 12: Dos proyectos con el mismo nombre en la lista (caso 6)

![captura 2](capturas/captura-02.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 13: Formulario tras «Limpiar cambios», sin el mensaje de error (caso 3)

![captura 3](capturas/captura-03.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 14: URL que no es de GitHub rechazada en el campo GitHub (caso 7)

![captura 4](capturas/captura-04.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

Ilustración 15: Proyecto reactivado (caso 10)

![captura 5](capturas/captura-05.png)

Fuente: Sistema de seguimiento de proyectos académicos, Grupo 12 (ejecución local del 28/11/2026)

## 4. Código de prueba

_Prueba de caja negra: se ejecutó a mano sobre la aplicación. Se adjuntan las pruebas automatizadas del repositorio que cubren la misma funcionalidad (y, en el escenario 8, el script de validación con Playwright)._

- [`test_proyectos.py`](codigo/test_proyectos.py) (original: `tests/test_proyectos.py`)

## 5. Resultado

**Ejecutada; 3 defecto(s) corregido(s); observaciones abiertas.** 10 casos ejecutados sobre el sistema en funcionamiento. Se detectaron y corrigieron 3 defecto(s) el 27/11/2026 y quedan observaciones abiertas (detalle en Salidas).
