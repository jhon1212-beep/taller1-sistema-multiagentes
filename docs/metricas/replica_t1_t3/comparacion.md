| corrida                         | prueba   | condicion          |   n |   media_ms |   de_ms |   mediana_ms | p95_ms                         |
|:--------------------------------|:---------|:-------------------|----:|-----------:|--------:|-------------:|:-------------------------------|
| original (02/12/2026)           | T1       | grafo_sin_latencia |  30 |      15.76 |    2.84 |        14.78 | 20.73                          |
| original (02/12/2026)           | T2       | lectura_paralela   |  30 |     314.82 |    1.79 |       314.39 | 318.41                         |
| original (02/12/2026)           | T3       | lectura_secuencial |  30 |     901.11 |    0.3  |       901.02 | 901.29                         |
| original (02/12/2026)           | T3/T2    | aceleracion        |  30 |       2.86 |  nan    |       nan    | Mann-Whitney U=900, p=1.49e-11 |
| réplica linux_seed2026          | T1       | grafo_sin_latencia |  30 |      17.41 |    4.04 |        16.93 | 25.55                          |
| réplica linux_seed2026          | T2       | lectura_paralela   |  30 |     316.49 |    2.96 |       316.25 | 321.83                         |
| réplica linux_seed2026          | T3       | lectura_secuencial |  30 |     901.42 |    0.48 |       901.24 | 902.58                         |
| réplica linux_seed2026          | T3/T2    | aceleracion        |  30 |       2.85 |  nan    |       nan    | Mann-Whitney U=900, p=1.50e-11 |
| réplica linux_seed2026_corrida2 | T1       | grafo_sin_latencia |  30 |      16.21 |    3.04 |        16.08 | 22.42                          |
| réplica linux_seed2026_corrida2 | T2       | lectura_paralela   |  30 |     316.1  |    2.41 |       315.59 | 321.08                         |
| réplica linux_seed2026_corrida2 | T3       | lectura_secuencial |  30 |     901.5  |    0.68 |       901.26 | 903.0                          |
| réplica linux_seed2026_corrida2 | T3/T2    | aceleracion        |  30 |       2.85 |  nan    |       nan    | Mann-Whitney U=900, p=1.51e-11 |
