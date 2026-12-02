# Minuto da parede no Chromium

Vista comparável da tabela: modo 3D, pista toda, DPR 1. Cada célula mostra média / pior segundo, em ms. A média é a mediana das médias por processo. O pior segundo é o maior valor das medianas das médias por segundo. As demais vistas estão nos JSON.

Cobertura registrada: 14 de 1.920 vistas por repetição, com 0 de 384 combinações com cinco rodadas.

## Física por passo

| Pista | Bolinhas iniciais | Repetições a/b/c/d | a · 1 | b · 2 | c · ref. | d · 3 |
|---|---:|---|---|---|---|---|
| cima4 | 0 | 1/1/2/2 | 0,06 / 0,08 (s1) | 0,06 / 0,09 (s1) | 0,07 / 0,09 (s1) | 0,07 / 0,09 (s1) |
| cima4 | 200 | 1/1/1/1 | 5,88 / 23,42 (s4) | 1,02 / 3,99 (s18) | 1,00 / 3,44 (s1) | 1,08 / 3,91 (s15) |
| cima4 | 1000 | 1/1/1/1 | 27,77 / 88,95 (s18) | 5,49 / 17,64 (s1) | 5,26 / 16,32 (s16) | 5,14 / 16,48 (s15) |

## Desenho por quadro

| Pista | Bolinhas iniciais | Repetições a/b/c/d | a · 1 | b · 2 | c · ref. | d · 3 |
|---|---:|---|---|---|---|---|
| cima4 | 0 | 1/1/2/2 | 13,24 / 18,80 (s1) | 17,08 / 21,95 (s60) | 13,83 / 20,12 (s1) | 16,72 / 19,73 (s2) |
| cima4 | 200 | 1/1/1/1 | 16,31 / 26,15 (s1) | 20,11 / 33,35 (s19) | 17,24 / 26,50 (s1) | 20,39 / 25,00 (s17) |
| cima4 | 1000 | 1/1/1/1 | 22,78 / 47,80 (s19) | 29,53 / 59,40 (s1) | 26,24 / 52,80 (s18) | 28,36 / 51,95 (s15) |

## T0 na Maratona

Médias nos cinco segundos antes e depois. Desenho total e só faixa/rastro aparecem em colunas distintas.

| Bolinhas iniciais | Candidata | Assinatura | Física antes → depois | Desenho total antes → depois | Só faixa/rastro depois | Só faixa/rastro s56–60 | Vivas em T0 | Mortes pela parede s1–5 |
|---:|---|---|---:|---:|---:|---:|---:|---:|
| 0 | a | 1 | 0,15 → 0,08 | 10,33 → 14,79 | 5,20 | 4,19 | 0 | 0 |
| 0 | b | 2 | 0,18 → 0,07 | 10,87 → 17,47 | 7,12 | 8,93 | 0 | 0 |
| 0 | c | Referência | 0,16 → 0,07 | 11,53 → 16,12 | 5,56 | 4,38 | 0 | 0 |
| 0 | d | 3 | 0,18 → 0,08 | 12,03 → 18,80 | 7,52 | 6,85 | 0 | 0 |
| 200 | a | 1 | 3,17 → 19,86 | 13,65 → 21,59 | 6,84 | 5,01 | 200 | 0 |
| 200 | b | 2 | 2,83 → 3,16 | 12,26 → 22,52 | 8,26 | 7,97 | 200 | 0 |
| 200 | c | Referência | 3,07 → 3,01 | 13,45 → 20,28 | 6,38 | 5,20 | 200 | 0 |
| 200 | d | 3 | 3,11 → 3,18 | 13,49 → 21,99 | 7,98 | 7,96 | 200 | 0 |
| 1000 | a | 1 | 9,88 → 72,63 | 28,62 → 35,26 | 5,05 | 4,97 | 999 | 0 |
| 1000 | b | 2 | 14,62 → 15,98 | 40,87 → 53,34 | 9,19 | 7,79 | 999 | 0 |
| 1000 | c | Referência | 14,47 → 14,42 | 40,98 → 45,43 | 6,84 | 5,24 | 999 | 0 |
| 1000 | d | 3 | 13,66 → 13,32 | 41,76 → 43,71 | 7,63 | 7,68 | 999 | 0 |
