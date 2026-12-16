# Pruebas de Seguridad - Sprint 2

| ID Prueba | Qué se prueba | Herramienta | Resultado | Hallazgo y corrección | Evidencia |
| :--- | :--- | :--- | :--- | :--- | :--- |
| SEG-01 | Dependencias | pip-audit / npm audit |Fallido (17 vulnerabilidades encontradas) |Hallazgo: pyjwt 2.13.0 en backend y vite/source-map-js en frontend tienen vulnerabilidades altas. Corrección: Se actualizó pyjwt a 2.15.0 y se ejecutó npm audit fix. | SEG_audit.txt |
| SEG-02 | Inyección SQL | pytest + sqlmap | Aprobado (23 de 23; sqlmap: 0 parámetros inyectables) | Sin hallazgos. El backend solo usa el ORM con parámetros | docs/pruebas/seguridad/seg02_* |
| SEG-03 | Escaneo general | OWASP ZAP | | | SEG_zap.html |
| SEG-04 | Rate limiting LLM | pytest | Aprobado con hallazgo (5 de 5) | 13 s entre solicitudes, 1 solicitud por corte, sin reintentos ante 429. Hallazgo SEG-04-H1: /auth/login y /consolidacion sin límite | docs/pruebas/seguridad/seg04_* |
| SEG-05 | Prompt injection | commit malicioso + LLM simulado | Aprobado con hallazgos (6 de 6) | Las alertas no cambian y no se filtran nombres. Hallazgos SEG-05-H1 (texto que niega la alerta) y SEG-05-H2 (correos) | docs/pruebas/seguridad/seg05_* |