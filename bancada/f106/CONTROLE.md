# Controle da candidata de memória a630813

A e A2 usam a v2.95 b340a53. B usa a630813. Cada rodada tem 30 ciclos por braço. A comparação usa a mediana dos ciclos 2 a 30 de cada braço. Normalização por ciclo = tempo × MHz do núcleo do renderer / 3000. Cada Δ é calculado dentro da rodada antes da agregação. Por isso a diferença entre duas colunas de medianas pode ser diferente da mediana dos Δ. [Método e reprodução](REPRODUZIR.md) · [Resumo em JSONL](evidencias/resumo.jsonl).

## Série principal

As seis rodadas válidas somaram 540 ciclos com carga e MHz. Início e pico de load1 na Maratona foram 8,80/8,80, 2,45/9,38 e 3,19/5,18. Na Longa foram 2,06/3,40, 6,48/11,53 e 3,32/6,87. A tentativa inicial da segunda rodada da Longa começou em 6,66 e chegou a 18,73. Foi descartada inteira e repetida. O código 76 identifica o descarte na [fila de resultados](evidencias/controle/etapas.tsv).

Na Maratona todos os Δ de tempo ficaram dentro do maior A/A, tanto crus quanto normalizados. Na Longa a segunda rodada válida excedeu o maior A/A no tempo cru. A média dos três Δ crus também excedeu o limite. A mediana dos Δ crus e todos os Δ normalizados ficaram dentro do limite. A frequência menor durante B é compatível com essa diferença. A causa exata da oscilação não foi isolada. A rodada continua no cálculo.

O PSS de B da segunda rodada da Longa foi 346,81 MiB após Voltar, bem abaixo das outras duas. O efeito também aparece nos processos auxiliares, inclusive de rede e de tracing. O valor de PSS varia com o compartilhamento de páginas. A queda de PSS da própria sessão entre Testar aberto e Voltar oferece outro controle. Heap e área viva de canvas diminuíram em todos os trios.

### Maratona

| Rodada | Medida | A | B | A2 | B − média | A/A da rodada |
|---:|---|---:|---:|---:|---:|---:|
| 1 | MHz | 4198,87 | 4748,47 | 4905,58 | +196,25 | 706,72 |
| 1 | Cru (ms) | 3012,10 | 2652,40 | 2556,10 | -131,70 | 456,00 |
| 1 | A 3 GHz (ms) | 4211,85 | 4192,26 | 4186,65 | -6,99 | 25,20 |
| 2 | MHz | 3734,62 | 4666,71 | 4806,99 | +395,91 | 1072,37 |
| 2 | Cru (ms) | 3365,10 | 2678,30 | 2604,00 | -306,25 | 761,10 |
| 2 | A 3 GHz (ms) | 4150,23 | 4183,64 | 4207,34 | +4,86 | 57,11 |
| 3 | MHz | 4702,86 | 4796,53 | 4536,61 | +176,79 | 166,26 |
| 3 | Cru (ms) | 2736,10 | 2613,10 | 2804,90 | -157,40 | 68,80 |
| 3 | A 3 GHz (ms) | 4260,70 | 4223,35 | 4180,20 | +2,90 | 80,51 |

| Medida | Mediana das bases pareadas | Mediana de B | Δ mediano | Δ médio | Maior A/A |
|---|---:|---:|---:|---:|---:|
| Cru (ms) | 2784,10 | 2652,40 | -157,40 | -198,45 | 761,10 |
| A 3 GHz (ms) | 4199,25 | 4192,26 | +2,90 | +0,26 | 80,51 |
| Heap (MiB) | 50,87 | 21,92 | -28,95 | -29,29 | 4,59 |
| PSS fora (MiB) | 686,24 | 614,75 | -77,20 | -74,99 | 24,33 |
| PSS devolvido (MiB) | 11,57 | 87,73 | +80,03 | +78,11 | 12,32 |
| Canvas (Mpx) | 28,67 | 7,77 | -20,89 | -21,69 | 4,78 |
| Sombras (Mpx) | 18,00 | 0,00 | -18,00 | -18,00 | 0,00 |

### Longa

| Rodada | Medida | A | B | A2 | B − média | A/A da rodada |
|---:|---|---:|---:|---:|---:|---:|
| 1 | MHz | 4910,42 | 4926,35 | 4873,86 | +34,21 | 36,56 |
| 1 | Cru (ms) | 2012,30 | 2017,80 | 1988,60 | +17,35 | 23,70 |
| 1 | A 3 GHz (ms) | 3306,33 | 3280,82 | 3260,63 | -2,65 | 45,70 |
| 2 | MHz | 4786,56 | 3164,06 | 4594,27 | -1526,36 | 192,29 |
| 2 | Cru (ms) | 2081,30 | 3098,80 | 2178,90 | +968,70 | 97,60 |
| 2 | A 3 GHz (ms) | 3291,52 | 3295,90 | 3303,49 | -1,61 | 11,96 |
| 3 | MHz | 4604,61 | 4469,26 | 4123,76 | +105,08 | 480,84 |
| 3 | Cru (ms) | 2189,00 | 2237,50 | 2386,10 | -50,05 | 197,10 |
| 3 | A 3 GHz (ms) | 3290,99 | 3302,50 | 3355,32 | -20,65 | 64,33 |

| Medida | Mediana das bases pareadas | Mediana de B | Δ mediano | Δ médio | Maior A/A |
|---|---:|---:|---:|---:|---:|
| Cru (ms) | 2130,10 | 2237,50 | +17,35 | +312,00 | 197,10 |
| A 3 GHz (ms) | 3297,50 | 3295,90 | -2,65 | -8,30 | 64,33 |
| Heap (MiB) | 44,56 | 21,18 | -23,38 | -23,35 | 0,18 |
| PSS fora (MiB) | 620,72 | 564,61 | -57,04 | -121,34 | 6,11 |
| PSS devolvido (MiB) | 7,84 | 52,49 | +41,20 | +42,32 | 12,24 |
| Canvas (Mpx) | 24,54 | 4,02 | -20,51 | -20,25 | 1,56 |
| Sombras (Mpx) | 18,00 | 0,00 | -18,00 | -18,00 | 0,00 |

## Confirmação independente da Longa

Depois de ver o Δ cru de +968,70 ms, repetimos mais três trios completos da Longa sem alterar a série principal, a instrumentação nem o limite original de três horas. Foram 270 ciclos adicionais. O load1 inicial/máximo foi 5,44/5,44, 4,03/8,88 e 8,13/8,13. Os três Δ crus e os três normalizados ficaram dentro dos limites da confirmação. Em seis trios válidos da Longa, a piora crua acima do A/A ocorreu uma vez. Nenhum Δ normalizado ultrapassou o A/A. A observação é compatível com variação de frequência e não demonstra ganho de velocidade. [Resumo separado](evidencias/confirmacao.jsonl).

### Longa

| Rodada | Medida | A | B | A2 | B − média | A/A da rodada |
|---:|---|---:|---:|---:|---:|---:|
| 1 | MHz | 4519,72 | 4658,16 | 4591,09 | +102,75 | 71,37 |
| 1 | Cru (ms) | 2176,10 | 2132,50 | 2177,80 | -44,45 | 1,70 |
| 1 | A 3 GHz (ms) | 3310,28 | 3300,52 | 3317,11 | -13,18 | 6,83 |
| 2 | MHz | 3966,39 | 4432,52 | 3918,42 | +490,11 | 47,97 |
| 2 | Cru (ms) | 2482,20 | 2182,40 | 2505,40 | -311,40 | 23,20 |
| 2 | A 3 GHz (ms) | 3316,11 | 3271,05 | 3256,49 | -15,25 | 59,62 |
| 3 | MHz | 3612,67 | 3712,05 | 4236,09 | -212,33 | 623,42 |
| 3 | Cru (ms) | 2729,40 | 2619,10 | 2351,20 | +78,80 | 378,20 |
| 3 | A 3 GHz (ms) | 3259,12 | 3238,72 | 3325,21 | -53,45 | 66,09 |

| Medida | Mediana das bases pareadas | Mediana de B | Δ mediano | Δ médio | Maior A/A |
|---|---:|---:|---:|---:|---:|
| Cru (ms) | 2493,80 | 2182,40 | -44,45 | -92,35 | 378,20 |
| A 3 GHz (ms) | 3292,17 | 3271,05 | -15,25 | -27,29 | 66,09 |
| Heap (MiB) | 44,65 | 21,18 | -23,46 | -23,46 | 0,06 |
| PSS fora (MiB) | 617,01 | 567,96 | -44,87 | -47,24 | 2,31 |
| PSS devolvido (MiB) | 6,33 | 58,14 | +51,80 | +49,14 | 4,62 |
| Canvas (Mpx) | 24,54 | 4,02 | -20,51 | -20,51 | 0,00 |
| Sombras (Mpx) | 18,00 | 0,00 | -18,00 | -18,00 | 0,00 |
