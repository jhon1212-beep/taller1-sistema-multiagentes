# FUN-08 — Fuente caída (CP-18 y RN-002)

**Tipo:** Pruebas de funcionalidad · **Grupo 12 · Taller Integrador I** · **Repositorio:** jhon1212-beep/taller1-sistema-multiagentes

## 1. Escenario

**Datos de entrada:** GitHub o Notion no disponibles (error de autorización o conexión)

**Entorno:** El Supervisor marca la fuente como fallida, continúa con las demás y no interpreta la falta de datos como inactividad

## 2. Datos técnicos

**Módulos:** supervisor.py, motor.py, rutas.py

**Método:** Tabla de decisión: fuente disponible o caída

**Herramientas:** pytest sobre el dataset controlado TA-017 (corte 12/10/2026 23:59:59, hora de Lima); servicios reales donde se indica. Entorno general en [`../README.md`](../README.md).

## 3. Salidas

| **Caso** | **Condición o entrada**                  | **Resultado esperado**                              | **Resultado obtenido**               | **Estado**   |
|----------|------------------------------------------|-----------------------------------------------------|--------------------------------------|--------------|
| CP-18    | Una fuente caída durante el corte        | No se generan alertas de inactividad por esa fuente | No se generan alertas de inactividad | **Aprobado** |
| RN-002   | GitHub caído o token de Notion no válido | La fuente queda en fallo y las demás se procesan    | La fuente queda marcada como fallida | **Aprobado** |

![Panel «Estado de las fuentes»: 2 de 3 disponibles, con Notion en integración fallida (simulación del prototipo).](capturas/figura-01.png)

**Figura 24.** Panel «Estado de las fuentes»: 2 de 3 disponibles, con Notion en integración fallida (simulación del prototipo).

*Fuente: docs/sprint2/evidencias/semana9/ta020/06_estado_fuentes_fallo.png*

## 4. Código de prueba

- [`test_fallos_fuentes.py`](codigo/test_fallos_fuentes.py) (original: `tests/test_fallos_fuentes.py`)
- [`test_cp12_cp19.py`](codigo/test_cp12_cp19.py) (original: `tests/integration/test_cp12_cp19.py`)

## 5. Resultado

**2 aprobados de 2 verificaciones.**
