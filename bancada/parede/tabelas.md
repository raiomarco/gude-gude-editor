# Minuto da parede no Chromium

A tabela principal usa o modo 3D, câmera na pista toda e DPR 1. Cada célula mostra média / pior segundo, em ms. A média é a mediana das médias por processo. O pior segundo é o maior valor das medianas das médias por segundo. As demais vistas estão nos JSON.

A coleta registrou 288 de 288 pares de vista e rodada, com 96 de 96 combinações com 3 rodadas.

## Física por passo

| Pista | Bolinhas iniciais | Repetições a/b/c/d | a · 1 | b · 2 | c · ref. | d · 3 |
|---|---:|---|---|---|---|---|
| cima1 | 0 | 3/3/3/3 | 0,00 / 0,01 (s12) | 0,00 / 0,01 (s1) | 0,00 / 0,01 (s1) | 0,00 / 0,01 (s1) |
| cima1 | 200 | 3/3/3/3 | 1,11 / 1,77 (s31) | 0,66 / 1,09 (s25) | 0,60 / 1,01 (s31) | 0,67 / 1,12 (s31) |
| cima1 | 1000 | 3/3/3/3 | 3,87 / 8,44 (s11) | 2,22 / 4,95 (s12) | 2,18 / 4,59 (s11) | 2,12 / 4,58 (s6) |
| cima4 | 0 | 3/3/3/3 | 0,07 / 0,09 (s1) | 0,07 / 0,09 (s1) | 0,07 / 0,09 (s1) | 0,07 / 0,09 (s1) |
| cima4 | 200 | 3/3/3/3 | 5,88 / 20,32 (s5) | 1,01 / 3,50 (s15) | 0,99 / 3,35 (s1) | 0,97 / 3,28 (s16) |
| cima4 | 1000 | 3/3/3/3 | 33,76 / 101,11 (s15) | 5,07 / 16,33 (s18) | 5,24 / 15,58 (s15) | 5,04 / 15,21 (s16) |

## Desenho por quadro

| Pista | Bolinhas iniciais | Repetições a/b/c/d | a · 1 | b · 2 | c · ref. | d · 3 |
|---|---:|---|---|---|---|---|
| cima1 | 0 | 3/3/3/3 | 5,84 / 6,65 (s1) | 5,22 / 5,55 (s7) | 5,89 / 7,35 (s34) | 5,54 / 6,35 (s27) |
| cima1 | 200 | 3/3/3/3 | 6,06 / 7,10 (s1) | 5,68 / 6,50 (s34) | 5,59 / 6,90 (s1) | 5,90 / 6,65 (s34) |
| cima1 | 1000 | 3/3/3/3 | 7,62 / 11,95 (s1) | 7,30 / 11,55 (s12) | 7,61 / 11,25 (s1) | 7,22 / 10,65 (s1) |
| cima4 | 0 | 3/3/3/3 | 15,28 / 21,85 (s1) | 18,11 / 20,30 (s9) | 14,78 / 21,90 (s1) | 18,05 / 20,90 (s2) |
| cima4 | 200 | 3/3/3/3 | 16,31 / 26,15 (s1) | 19,22 / 23,35 (s14) | 16,28 / 26,25 (s1) | 18,43 / 22,25 (s7) |
| cima4 | 1000 | 3/3/3/3 | 26,64 / 55,05 (s21) | 28,03 / 53,60 (s19) | 26,24 / 50,00 (s1) | 28,14 / 49,05 (s16) |

## Desenho nas demais vistas

Média / pior segundo em ms. Em cada célula, a última contagem é a mediana de quadros de desenho acima de 16,7 ms durante o minuto.

| Pista | Bolinhas iniciais | Modo | Câmera | DPR | a · 1 | b · 2 | c · ref. | d · 3 |
|---|---:|---|---|---:|---|---|---|---|
| cima1 | 0 | 3d | segue | 1 | 14,81 / 31,25 (s27) · 20 | 12,59 / 31,65 (s17) · 16 | 12,95 / 35,20 (s20) · 18 | 13,25 / 32,70 (s17) · 19 |
| cima1 | 0 | simples | segue | 1 | 0,56 / 1,00 (s1) · 0 | 0,24 / 0,40 (s37) · 0 | 0,48 / 1,30 (s6) · 0 | 0,26 / 0,35 (s1) · 0 |
| cima1 | 0 | simples | toda | 1 | 0,75 / 1,55 (s1) · 0 | 0,33 / 0,55 (s1) · 0 | 0,66 / 1,55 (s1) · 0 | 0,33 / 0,55 (s1) · 0 |
| cima1 | 200 | 3d | segue | 1 | 15,17 / 33,30 (s31) · 25 | 14,77 / 34,15 (s17) · 25 | 14,77 / 34,25 (s17) · 21 | 14,68 / 32,60 (s17) · 23 |
| cima1 | 200 | simples | segue | 1 | 0,60 / 2,30 (s54) · 0 | 0,33 / 0,45 (s31) · 0 | 0,57 / 1,05 (s1) · 0 | 0,31 / 0,55 (s34) · 0 |
| cima1 | 200 | simples | toda | 1 | 0,84 / 1,80 (s1) · 0 | 0,44 / 0,75 (s1) · 0 | 0,83 / 1,75 (s1) · 0 | 0,44 / 0,75 (s34) · 0 |
| cima1 | 1000 | 3d | segue | 1 | 15,08 / 34,45 (s20) · 23 | 14,67 / 33,75 (s17) · 22 | 15,09 / 35,45 (s27) · 24 | 14,81 / 35,25 (s17) · 23 |
| cima1 | 1000 | simples | segue | 1 | 0,66 / 1,25 (s1) · 0 | 0,41 / 0,80 (s11) · 0 | 0,67 / 1,20 (s1) · 0 | 0,39 / 0,75 (s11) · 0 |
| cima1 | 1000 | simples | toda | 1 | 0,92 / 1,95 (s1) · 0 | 0,55 / 1,15 (s11) · 0 | 0,92 / 1,95 (s1) · 0 | 0,55 / 1,10 (s11) · 0 |
| cima4 | 0 | 3d | segue | 1 | 74,73 / 114,00 (s36) · 119 | 77,42 / 109,10 (s36) · 120 | 80,21 / 111,65 (s36) · 119 | 91,14 / 123,50 (s51) · 120 |
| cima4 | 0 | simples | segue | 1 | 18,01 / 20,15 (s1) · 108 | 22,72 / 26,75 (s40) · 120 | 19,27 / 22,60 (s26) · 120 | 26,27 / 29,60 (s18) · 120 |
| cima4 | 0 | simples | toda | 1 | 21,38 / 26,50 (s1) · 120 | 22,88 / 26,55 (s40) · 120 | 23,08 / 26,95 (s1) · 120 | 26,46 / 29,45 (s51) · 120 |
| cima4 | 200 | 3d | segue | 1 | 78,05 / 115,75 (s19) · 119 | 82,21 / 115,90 (s42) · 120 | 77,11 / 114,25 (s51) · 119 | 77,32 / 105,10 (s36) · 120 |
| cima4 | 200 | simples | segue | 1 | 18,89 / 21,20 (s1) · 120 | 24,10 / 27,35 (s19) · 120 | 18,57 / 22,40 (s17) · 119 | 22,60 / 25,60 (s17) · 120 |
| cima4 | 200 | simples | toda | 1 | 22,66 / 27,90 (s1) · 120 | 24,19 / 28,35 (s19) · 120 | 22,31 / 28,10 (s35) · 120 | 22,80 / 26,70 (s17) · 120 |
| cima4 | 1000 | 3d | segue | 1 | 74,75 / 104,35 (s36) · 119 | 84,50 / 121,25 (s36) · 120 | 81,95 / 111,80 (s34) · 119 | 84,56 / 108,30 (s51) · 120 |
| cima4 | 1000 | simples | segue | 1 | 18,22 / 22,55 (s16) · 105 | 24,91 / 29,35 (s23) · 120 | 19,83 / 22,65 (s16) · 120 | 24,85 / 27,30 (s16) · 120 |
| cima4 | 1000 | simples | toda | 1 | 21,56 / 27,75 (s16) · 120 | 24,96 / 29,60 (s16) · 120 | 23,56 / 28,30 (s16) · 120 | 25,02 / 29,05 (s16) · 120 |

## T0 na Maratona

Médias nos cinco segundos antes e depois. Desenho total e só faixa/rastro aparecem em colunas distintas.

| Bolinhas iniciais | Candidata | Assinatura | Física antes → depois | Desenho total antes → depois | Só faixa/rastro depois | Só faixa/rastro s56–60 | Vivas em T0 | Mortes pela parede s1–5 |
|---:|---|---|---:|---:|---:|---:|---:|---:|
| 0 | a | 1 | 0,18 → 0,08 | 11,99 → 17,86 | 6,15 | 4,85 | 0 | 0 |
| 0 | b | 2 | 0,19 → 0,08 | 12,58 → 18,93 | 7,66 | 8,38 | 0 | 0 |
| 0 | c | Referência | 0,17 → 0,08 | 11,73 → 17,54 | 5,97 | 4,67 | 0 | 0 |
| 0 | d | 3 | 0,20 → 0,08 | 12,26 → 18,80 | 7,55 | 7,29 | 0 | 0 |
| 200 | a | 1 | 3,17 → 19,86 | 13,65 → 21,59 | 6,84 | 5,01 | 200 | 0 |
| 200 | b | 2 | 2,83 → 2,87 | 12,26 → 20,88 | 7,83 | 7,76 | 200 | 0 |
| 200 | c | Referência | 2,91 → 2,96 | 12,89 → 20,12 | 6,38 | 5,06 | 200 | 0 |
| 200 | d | 3 | 2,88 → 2,86 | 12,70 → 20,76 | 7,58 | 7,33 | 200 | 0 |
| 1000 | a | 1 | 12,89 → 94,59 | 39,50 → 44,90 | 6,66 | 5,35 | 999 | 0 |
| 1000 | b | 2 | 13,58 → 14,83 | 40,10 → 48,60 | 8,61 | 7,49 | 999 | 0 |
| 1000 | c | Referência | 13,15 → 13,86 | 38,47 → 43,16 | 6,46 | 5,24 | 999 | 0 |
| 1000 | d | 3 | 12,77 → 13,32 | 38,96 → 43,71 | 7,63 | 7,34 | 999 | 0 |

## Diferenças pareadas que discriminam as hipóteses

- Projeção global com 200 bolinhas iniciais. Degrau na física em T0, descontado o degrau de c, 16,76 ms [13,84–18,54], n=3 por passo.
- Projeção global com 1000 bolinhas iniciais. Degrau na física em T0, descontado o degrau de c, 80,66 ms [62,80–87,76], n=3 por passo.
- Rastro inteiro com zero bolinhas. Crescimento do início ao fim, descontada a variação da faixa com recorte global, 0,98 ms [0,47–2,88], n=3 por quadro.
- A versão incremental com mil bolinhas ainda registrou 46,50 ms de máximo e 15,80 ms de p95 de física no primeiro segundo, pelas medianas dos processos.

Esses contrastes medem o editor. O relato da live situa o início do engasgo antes de qualquer morte. Ele deixa em aberto qual implementação existe no jogo fechado.
