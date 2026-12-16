# Segunda verificación independiente de las 15 citas del estado del arte

Fecha: 15/12/2026. Verificación hecha con asistencia de IA (Claude), sin usar la
tabla de Notion del equipo como fuente: cada cita se buscó de nuevo en la editorial,
DBLP, researchr, repositorios institucionales o la página del autor.

**Criterios.** (1) El artículo existe con ese título y esos autores; (2) revista,
volumen, número, año y páginas o número de artículo; (3) DOI resuelto en una fuente
externa; (4) muestra y métrica principal del informe frente al resumen publicado.

| Ref. | Artículo (primer autor, año) | Existe | Revista, vol.(n.º), año, págs./art. verificados | DOI | Muestra y métrica del informe | Corrección aplicada |
|---|---|---|---|---|---|---|
| [1] | Eraslan et al., 2020 | Sí | J. Syst. Softw. 167, 2020, art. 110613 | 10.1016/j.jss.2020.110613 | 90 % satisfechos: coincide con la ficha; revisar en el PDF | Ninguna |
| [2] | Kopec-Harding et al., 2023 | Sí | J. Syst. Softw. 206, 2023, art. 111839 | No hallado en fuente externa | ≥ 50 % de equipos y umbral < 14 %: revisar en el PDF | Ninguna |
| [3] | Chen et al., 2020 | Sí | IEEE Access 8, 2020, pp. 167341–167354 | 10.1109/ACCESS.2020.3024102 | KNN 87 %, F1 0,914 / 0,727: revisar en el PDF | Ninguna |
| [4] | Van Petegem et al., 2023 | Sí | J. Educ. Comput. Res. 61(1), 2023, pp. 68–95 | 10.1177/07356331221085595 | N = 2 080; exactitud balanceada 60–80 %: revisar en el PDF | Ninguna |
| [5] | Fujs et al., 2026 | Sí | Autom. Softw. Eng. 33(3), 2026, art. 88 | 10.1007/s10515-026-00633-w | N = 23, ρ = 0,763: revisar en el PDF (hay paquete de replicación público) | Añadidos n.º 3, art. 88 y DOI |
| [6] | Tushev et al., 2020 | Sí | Comput. Sci. Educ. 30(2), 2020, pp. 155–186 | 10.1080/08993408.2019.1696168 | n = 91, 18 equipos, R² = 0,0115: revisar en el PDF | Ninguna |
| [7] | Włodarski et al., 2022 | Sí | Inf. Softw. Technol. 144, 2022, art. 106787 | 10.1016/j.infsof.2021.106787 | 18 equipos; 60,0 / 46,43 / 42,86 %: revisar en el PDF | Añadido DOI |
| [8] | Hundhausen et al., 2023 | Sí | ACM Trans. Comput. Educ. 23(3), 2023, art. 33 | 10.1145/3593592 | n = 117, 23 equipos; 92 % / 81 % / 83 %: revisar en el PDF | Ninguna |
| [9] | Chang y Shokrolah Shirazi, 2022 | Sí | Informatics in Education 21(4), 2022, pp. 605–634 | 10.15388/infedu.2022.25 | 2 equipos, 5 sprints; 50 %: revisar en el PDF | Ninguna |
| [10] | Sa'adah et al., 2026 | Sí | Comput. Appl. Eng. Educ. 34(1), 2026, art. e70124 (en línea desde dic. 2025) | 10.1002/cae.70124 | 51 estudiantes, 9 equipos; R² = 0,26: revisar en el PDF | Añadidos art. e70124 y DOI |
| [11] | Licorish et al., 2024 | Sí | Inf. Softw. Technol. 167, marzo 2024, art. 107377 | 10.1016/j.infsof.2023.107377 | 36 estudiantes, 930 respuestas: revisar en el PDF | Añadido DOI |
| [12] | Schekkerman y Capiluppi, 2026 | Sí | Comput. Appl. Eng. Educ. 34(3), mayo 2026, art. e70204 | 10.1002/cae.70204 | **118 estudiantes y 28 equipos: confirmado en el resumen publicado** | Añadidos art. e70204 y DOI |
| [13] | Hellings y Haelermans, 2022 | Sí | Higher Education 83(1), 2022, pp. 1–18 | 10.1007/s10734-020-00560-z | 556 estudiantes; efecto 0,20 DE: revisar en el PDF | Ninguna |
| [14] | Licorish et al., 2022 | Sí | J. Syst. Softw. 186, 2022 (número de artículo no hallado) | No hallado en fuente externa | 105 estudiantes, hasta 17 h/semana: revisar en el PDF | Ninguna |
| [15] | Patani et al., 2024 | Sí | Comput. Appl. Eng. Educ. (Wiley), en línea 18/05/2024; vol. 32(5) según la ficha, no confirmado | No hallado en fuente externa | **319 estudiantes de pregrado: confirmado en el resumen publicado** | Ninguna |

## Resultado

- **15 de 15** artículos existen con el título y los autores citados (100 %).
- **15 de 15** coinciden en revista y año; **13 de 15** tienen volumen y páginas o
  número de artículo confirmados fuera de Notion.
- **12 de 15** tienen DOI confirmado; 5 DOI eran nuevos y se añadieron al informe.
  Faltan [2], [14] y [15].
- **2 de 15** métricas (tamaño de muestra de [12] y [15]) se confirmaron en el
  resumen publicado. Las otras 13 cifras salen del cuerpo de los artículos, al que
  esta verificación no tuvo acceso: un integrante debe cotejarlas con el PDF.

## Pendiente para el equipo (cotejo con el PDF)

| Ref. | Cifra a cotejar | Revisor | ¿Coincide? |
|---|---|---|---|
| [1] | 55 % + 35 % = 90 % satisfechos | | |
| [2] | ≥ 50 % de equipos; < 14 % de participación esperada | | |
| [3] | Exactitud 0,87; F1 0,914 y 0,727; NB recall 0,833 / precisión 0,517 | | |
| [4] | Exactitud balanceada 60–65 %, ≈ 70 %, 75–80 %, ≈ 80 % | | |
| [5] | ρ = 0,763; p < 0,001; esfuerzo máx. 53,44 %; nota 91,26 | | |
| [6] | 90,2 / 82,2 / 71,6; R² = 0,0115 | | |
| [7] | 60,0 / 46,43 / 42,86 %; 93,35 / 80,27 / 77,15 % | | |
| [8] | 33/36, 29/36, 30/36; r = −0,45; r = 0,58 | | |
| [9] | 50 % de respuestas del equipo A | | |
| [10] | R² = 0,26; ρ = 0,39 | | |
| [11] | 70,22 commits; 9,28 / 4,89 / 5,44 issues; 20,61 ediciones de wiki | | |
| [13] | Efecto 0,20 y 0,25 | | |
| [14] | Hasta 17 h por semana | | |
