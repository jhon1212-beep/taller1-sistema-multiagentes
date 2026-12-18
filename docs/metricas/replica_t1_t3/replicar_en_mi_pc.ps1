# Réplica de T1–T3 en la laptop de un integrante, con la misma semilla (2026).
# Ejecutar desde la raíz del repositorio:
#   powershell -ExecutionPolicy Bypass -File docs/metricas/replica_t1_t3/replicar_en_mi_pc.ps1
$ErrorActionPreference = "Stop"
$env:PYTHONHASHSEED = "2026"
$usuario = ($env:USERNAME -replace '[^A-Za-z0-9]', '').ToLower()
$carpeta = "docs/metricas/replica_t1_t3"
$salida = "$carpeta/muestras_${usuario}_seed2026.csv"

python backend/scripts/medir_paralelismo.py --n 30 --seed 2026 --salida $salida
python "$carpeta/comparar_replica.py" | Out-File -Encoding utf8 "$carpeta/comparacion.md"

Write-Host ""
Write-Host "Listo. Revisa $carpeta/comparacion.md y sube estos archivos:"
Write-Host "  git add $salida $($salida -replace '\.csv$', '.entorno.json') $carpeta/comparacion.md $carpeta/comparacion.csv"
