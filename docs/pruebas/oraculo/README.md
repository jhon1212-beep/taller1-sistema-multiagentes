# Oráculo de pruebas TA-017: autoría y revisión independiente

El **oráculo** son los valores esperados contra los que se comparan el motor de
indicadores y las alertas: `indicadores_esperados` y `alertas_esperadas` de
`backend/app/modulos/evidencias/dataset/proyecto_demo.json`, más la hoja
`docs/sprint1/evidencias/TA-017_dataset.xlsx` usada en CP-11.

## Quién escribió el oráculo

Datos tomados del historial de Git (`git log` sobre cada archivo).

| Pieza | Autor | Fecha | Commit |
|---|---|---|---|
| Generador del dataset y valores esperados (`generar_dataset_demo.py`, `proyecto_demo.json`) | Henry Alain Mondragón Tirado | 13/10/2026 | `6024710` (TA-017) |
| Hoja de cálculo del dataset (`TA-017_dataset.xlsx`) | Generada con asistencia de IA (autor del commit: Claude Code) | 20/10/2026 | commit HU-001, AR-05, TA-017 |
| Cambio de definición de I2 y regeneración de valores (60,0 % y 62,5 %) | Luis Benjamín Reyes Guerrero | 07/11/2026 | `005bb95` |

Quién escribió lo que se prueba:

| Pieza | Autor |
|---|---|
| Motor de indicadores I1–I4 y reglas R1–R4 (`motor_indicadores.py`, TA-019) | Jhon Kevin Castro Méndez (20/10/2026) |
| Reglas R5 y R6, correcciones posteriores del motor | Luis Benjamín Reyes Guerrero |

**Riesgo declarado.** El oráculo y el motor los escribieron personas distintas
(Mondragón y Castro), pero Reyes modificó ambos en la semana 10 al unificar I2.
Un error de interpretación compartido podía pasar inadvertido. Por eso se hizo
la revisión de abajo.

## Revisión independiente

`revision_independiente.py` recalcula I1–I4 y R1–R4 desde las 76 evidencias
crudas, usando solo las definiciones escritas (docs/tecnica.md, Product Backlog
v6.0, notas de TA-019). **No importa ningún módulo de la aplicación ni del
generador**, así que no hereda sus errores.

```bash
python docs/pruebas/oraculo/revision_independiente.py
```

Resultado (15/12/2026, ver `resultado_revision.md`):

| Comprobación | Coincidencias |
|---|---|
| Indicadores I1–I4 (2 proyectos) | 8 de 8 |
| Alertas R1–R4 (regla, fuente y evidencia) | 13 de 13 |

El oráculo coincide con la revisión independiente.

**Alcance de la revisión.** El script fue escrito con asistencia de IA (Claude) a
partir de las definiciones, sin consultar el código del motor ni del generador.
Falta la firma de un revisor humano que no haya escrito el oráculo ni el motor;
el único integrante en esa situación es **Jhon Xavier Chávez Canaquiri**.

| Revisor | Rol | Fecha | Conformidad |
|---|---|---|---|
| Jhon Xavier Chávez Canaquiri | Revisor independiente (no escribió oráculo ni motor) | | ☐ |

R5 y R6 no forman parte del oráculo TA-017; R5 se validó aparte contra el
historial real del repositorio (3 de 3 commits marcados eran incoherencias reales).
