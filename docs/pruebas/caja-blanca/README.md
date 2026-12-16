# Pruebas de caja blanca — Grupo 12 · Taller Integrador I

**Fecha de ejecución:** 15/12/2026 (las 29 pruebas se escribieron el 14/12/2026) · **Herramientas:** pytest 9.1, coverage.py (cobertura de sentencias y de ramas), radon (complejidad ciclomática).

## 1. Por qué se aplican

El motor de indicadores y reglas decide qué valor tiene cada indicador (I1–I4) y qué es una alerta (R1–R6). Un error en una condición de ese código cambia lo que ve el docente sin que la interfaz lo note. Por eso se evalúa su lógica interna: sus decisiones, sus caminos y la cobertura de ramas. Se aplica a los componentes críticos; el resto del sistema se valida con pruebas de caja negra, integración y E2E.

## 2. Componentes críticos analizados

| Componente | Archivo | Complejidad ciclomática (radon) | Sentencias cubiertas | Ramas cubiertas | Cobertura combinada |
| --- | --- | --- | --- | --- | --- |
| Motor de indicadores y reglas | `backend/app/modulos/supervision/motor_indicadores.py` | `evaluar_reglas` 18 · `_tareas_al_corte` 11 · `parsear_fecha` 9 · `calcular_indicadores` 9 · `evaluar_r6` 9 · `_vencida` 6 | 147/147 | 60/60 | **100 %** |
| Regla R5 (coherencia del commit) | `backend/app/modulos/supervision/coherencia.py` | `revisar_commit` 19 | 31/31 | 12/12 | **100 %** |
| Seudonimización antes de Gemini | `backend/app/modulos/supervision/pseudonymizer.py` | `Pseudonymizer.__init__` 12 | 54/55 | 20/22 | **96,1 %** |
| Autenticación | `backend/app/modulos/autenticacion/servicio.py` | `cambiar_password` 6 | 63/64 | 13/14 | **97,4 %** |
| Verificación de pull requests | `backend/app/modulos/evidencias/pull_requests.py` | `_revisar_pr` 50 · `_revisar_tareas` 16 | 125/137 | 48/60 | **87,8 %** |
| Backend completo | `backend/app` | Promedio de los bloques analizados: B (6,5) | 3685/4094 | 830/1014 | **88,4 %** |

Fuente: [`../regresion_2026-12-15/log_pytest.txt`](../regresion_2026-12-15/log_pytest.txt) (suite completa con cobertura) y [`../logs/radon_complejidad_2026-12-15.log`](../logs/radon_complejidad_2026-12-15.log).

En `pull_requests.py` quedan sin cubrir las ramas de nombres de GitHub que se resuelven por coincidencia de palabras y las de tareas con varios PR propios; se registran como pendientes.

## 3. Método del camino básico

Para las funciones de decisión del motor se derivó un caso por cada camino independiente (número de caminos = complejidad ciclomática V(G)). El código está en [`tests/unit/test_caja_blanca_motor.py`](../../../tests/unit/test_caja_blanca_motor.py) (29 casos, 29 aprobados).

### 3.1 `parsear_fecha` — V(G) = 9

| Camino | Decisiones recorridas | Entrada | Resultado esperado | Obtenido |
| --- | --- | --- | --- | --- |
| C1 | valor es None | `None` | `None` | Aprobado |
| C2 | valor vacío | `""` | `None` | Aprobado |
| C3 | es datetime con zona | 13/11/2026 10:00 UTC | mismo instante | Aprobado |
| C4 | es datetime sin zona | 13/11/2026 10:00 | se asume UTC | Aprobado |
| C5 | es date | 13/11/2026 | inicio del día UTC | Aprobado |
| C6 | texto no ISO (ValueError) | `13/11/2026` | `None` | Aprobado |
| C7 | texto con «Z» | `2026-11-13T10:00:00Z` | 10:00 UTC | Aprobado |
| C8 | solo fecha y fin_de_dia | `2026-11-13`, fin_de_dia | 23:59:59.999999 | Aprobado |
| C9 | solo fecha sin fin_de_dia | `2026-11-13` | 00:00 | Aprobado |

### 3.2 `_vencida` (R1 e I3) — V(G) = 6

| Camino | Condición | Resultado esperado | Obtenido |
| --- | --- | --- | --- |
| C1 | estado «Listo» | no vencida | Aprobado |
| C2 | estado «Sin confirmar al corte» | no vencida | Aprobado |
| C3 | sin fecha límite | no vencida | Aprobado |
| C4 | fecha límite como `date` anterior al corte | vencida | Aprobado |
| C5 | fecha límite con texto inválido | no vencida | Aprobado |
| C6 | fecha límite el mismo día del corte | no vencida | Aprobado |
| C7 | fecha límite anterior al corte | vencida | Aprobado |

### 3.3 `_tareas_al_corte` (I1, I2, I3, R1 y R2 en cortes pasados) — V(G) = 11

| Camino | Condición | Resultado esperado | Obtenido |
| --- | --- | --- | --- |
| C1 | evidencia que no es de Notion | se descarta | Aprobado |
| C2 | creada y editada antes del corte | se conserva con su estado | Aprobado |
| C3 | creada después del corte | se descarta | Aprobado |
| C4 | creada antes, «Listo», editada después | se conserva como «Sin confirmar al corte» | Aprobado |
| C5 | creada antes, «En curso», editada después | se conserva con su estado | Aprobado |
| C6 | sin fecha de creación, editada antes | se conserva | Aprobado |
| C7 | sin fecha de creación, editada después | se descarta (criterio anterior) | Aprobado |
| C8 | sin fecha de creación ni de edición | se conserva | Aprobado |
| C9 | evidencia como objeto (dataclass) | se convierte y se marca igual | Aprobado |

### 3.4 `_parsear_corte`

Un caso válido (con hora y zona) y tres inválidos (sin hora, texto no ISO, sin zona) que deben lanzar `ValueError`: 4/4 aprobados.

## 4. Cómo reproducir

```powershell
# Desde la raíz del repositorio, con PostgreSQL de pruebas en DATABASE_URL
pip install pytest-cov radon
$env:PYTHONPATH="backend"
python -m pytest --cov=backend/app --cov-branch --cov-report=term
radon cc -s -a backend/app/modulos/supervision/motor_indicadores.py
```

## 5. Resultado

- 29/29 casos de camino básico aprobados.
- Cobertura de ramas del 100 % en el motor de indicadores y reglas y en la regla R5.
- Suite completa del backend (15/12/2026, PostgreSQL 16): 587 aprobadas, 7 omitidas, 3 hallazgos de seguridad abiertos (xfail), 0 fallos; cobertura combinada del backend: 88,4 %. Es la cifra oficial de `docs/cifras_oficiales.md`.
