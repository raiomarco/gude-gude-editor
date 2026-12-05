# Reaproveita a rampa quando um bloco cai

## Rodada 4 — v2.7

**Ganha na pista toda e empata seguindo a frente.** Na pista toda, o p95 do desenho caiu de 61,0 → 43,9 ms (28%) e melhorou nos três pares. Seguindo a frente, foi de 15,0 → 14,6 ms, com pares em direções diferentes.

Medi no surge (i9-13980HX, RTX 4090 Laptop), com Chromium 157.0.8103.38 em ANGLE/Vulkan numa janela X11 (Xvfb), CPUs 4–11 e limite de 4 GiB. A coleta rodou no Node 26.13.1 na CPU 2. Três pares intercalados de v2.7 (`0741412`) → PR 12 isolado na Maratona, 1.000 bolinhas, 3D, 1.280 × 720, DPR 1. Um desenho por passo em lotes, 180 quadros após o primeiro ganhador e 20 de aquecimento. A câmera que segue a frente usa zoom de 0,55×. Os cortes vêm do agendador da bancada.

No headless da bancada, o Chromium compunha o Canvas 2D em software. Isso mudava o custo do desenho e inflava os tempos da queda. Na janela, a composição passou pela GPU. A mesma rodada headless tinha dado 548,3 → 532,9 ms na pista toda e 496,4 → 461,2 ms seguindo a frente. Os números das versões anteriores abaixo são o histórico headless. O protocolo e as amostras em janela estão em `bancada/janela/` na branch `med/janela`.

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `47051c9`.

A v2.5 limita quantos ladrilhos são refeitos, e guarda parte das telas para reutilizar. A rampa ainda monta seus caminhos e passa as camadas pelas mesmas operações. O PR reaproveita essa rasterização. Aplicação limpa em `desenho.js`. Preservados o pool de telas, a cota e os ladrilhos fixos. A liberação do desenho também limpa as rampas guardadas.

**A/B em 03/12/2026.** p95 do desenho na Maratona. Toda 345,6 → 269,1 ms, redução de 22,1%. Segue 280,4 → 288,9 ms, sem ganho neste recorte. Dois pares por câmera, 180 quadros e 20 de aquecimento, 1.000 bolinhas, DPR 1. Load1 3,45–5,75.

**Prova.** 162/162 quadros com queda e 96/96 sem queda em DPR 1 e 2. Na pista guardada, os quadros coincidiram e a liberação zerou dois ladrilhos fixos e quatro rampas. Física do `d2f2987` byte a byte.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **p95 do desenho, toda 228,0 → 185,3 ms, segue 243,2 → 209,8 ms.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 1,60–3,95 / 1,89–3,12 / 2,28–3,13.

3D, Maratona, 1.000 bolinhas, 1.280 × 720, DPR 1, dois pares de 3.600 quadros por vista, 20 quadros de aquecimento. Um desenho por passo, com pausa do navegador a cada 300 passos. O agendador de queda é uma hipótese sobre o corrida.js fechado.

Na Maratona vazia, em dois pares dos primeiros 120 quadros, a rampa por ladrilho velho com a pista toda deu 46,70 → 3,32 ms, na média dos níveis -8 e -6.

Na segunda rodada seguindo a frente, a mediana usa o controle do lote e a candidata da repetição. Os dois começaram e terminaram com load1 abaixo de 4. Na primeira tomada da candidata o load1 terminou em 8,07 e no controle repetido terminou em 7,71.

> Os resultados a seguir são da campanha de desenvolvimento.

Candidata local `a632eb9` sobre a v2.0 (`6e572f1`). Na Maratona inteira, a rampa de um ladrilho velho caiu de 67,5 para 4,1 ms ao acrescentar F24 a F22+F23, na média dos dois níveis perfilados. A mesclagem com F22 é limpa e F23 conflita em `desenho.js`. A combinação das três está na `exp/queda-rampa`.

O desenho guarda os contornos e os `Path2D` em coordenadas da pista. O ladrilho usa as paredes já selecionadas e refaz o contorno apenas quando uma seleção forma outro intervalo. Os degradês acompanham a chave do ladrilho, que inclui a escala. Os grupos sem recorte dispensam `save` e `restore`.

Nos ladrilhos com pelo menos 24 faixas ou pontas, a rampa é guardada antes da máscara do piso. Quando um grupo muda, o desenho recompõe as faixas e pontas que tocam o retângulo afetado, na ordem original. Só essa área volta à cópia guardada. A pista guarda até 12 telas de 520 × 520 px, cerca de 12,4 MiB de pixels RGBA. O rasterizador usa o canvas inteiro. No Chromium, um `clip` externo no retângulo chegou a alterar até 2 valores de canal e foi descartado.

## Perfil da Maratona vazia

Média por ladrilho velho, em ms. São duas rodadas dos primeiros 120 quadros da queda. `k` é o nível do ladrilho, com largura de mundo `512 / 2**k`. Na F23, os dois níveis da vista inteira selecionaram cerca de 4.900 segmentos por ladrilho com paredes. Seguindo a frente, foram 42 no nível -2 e 11 no nível 0.

| Câmera | k | Largura em px de pista | Ladrilhos velhos | Rampa F23 → F24 | Ladrilho F23 → F24 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Toda, fallback | -8 | 131.072 | 20 | 64,97 → 4,47 | 81,56 → 20,57 |
| Toda, principal | -6 | 32.768 | 24 | 69,52 → 3,81 | 86,81 → 20,24 |
| Segue, fallback | -2 | 2.048 | 18 | 4,68 → 4,06 | 7,09 → 6,18 |
| Segue, principal | 0 | 512 | 150 | 1,19 → 1,15 | 2,05 → 2,00 |

Fases internas da rampa na F23. A tabela abaixo inclui os ladrilhos com paredes selecionadas. O tempo em uma chamada de Canvas pode incluir rasterização acumulada de chamadas anteriores. A fase “agrupar” já inclui a montagem de linhas. [Perfil por ladrilho](https://github.com/raiomarco/gude-gude-editor/blob/0f3a761/bancada/queda/perfil-rampa.jsonl.gz)

| Fase (ms por ladrilho) | Toda, k -8 | Toda, k -6 | Segue, k -2 | Segue, k 0 |
| --- | ---: | ---: | ---: | ---: |
| Agrupar | 0,73 | 1,02 | 0,01 | 0,02 |
| ↳ Montar linhas | 0,38 | 0,34 | <0,01 | 0,01 |
| Montar a faixa para recorte | 1,02 | 0,99 | 0,03 | 0,01 |
| `clip` de faixas abertas | 0,29 | 0,48 | 0,01 | 0,01 |
| Recorte de linhas fechadas | 0,22 | 0,21 | — | — |
| Montar caminhos dos traços | 4,10 | 4,13 | 0,10 | 0,03 |
| `stroke` (12 por faixa) | 7,10 | 7,44 | 0,13 | 0,06 |
| Criar / pintar os degradês | 0,12 / 0,09 | 0,13 / 0,09 | — | — |
| Copiar as camadas das pontas | 13,74 | 15,32 | — | — |
| Aplicar a máscara do chão | 1,74 | 2,20 | 0,34 | 0,17 |
| Copiar a rampa no ladrilho | 1,14 | 5,28 | 3,97 | 2,72 |

Em média, eram ~2.903–3.010 chamadas a `stroke` na vista inteira e 23–55 seguindo a frente. A rampa usa largura, cor e composição para os traços. O perfil encontrou zero chamadas de `filter` ou `shadowBlur`.

## Desenho 3D

**Hipótese da bancada.** O agendador representa uma suposição sobre o `corrida.js` fechado. A queda começa no primeiro ganhador ou no passo 300 sem bolinhas. Os cortes seguem os encaixes, preservando o Final. Durante a queda, a câmera de perto aponta para o próximo bloco a zoom 0,55.

Cada rodada da queda cronometra 3.600 chamadas de desenho, uma por passo de simulação de 1/60 s. O controle sem queda cronometra 600 passos após o mesmo gatilho, com a pista inteira parada ou com a câmera de perto interpolando entre os alvos. O ensaio usa 20 quadros de aquecimento e deixa o navegador avançar a cada 300 passos medidos. A física é cronometrada à parte. Os tempos 3D incluem o trabalho que o Chromium faz de forma síncrona nessas chamadas.

Surge, Chromium 157.0.8103.38, RTX 4090 Laptop em ANGLE/Vulkan, 1.280 × 720, DPR 1. Chromium nas CPUs 16–17 e Node na CPU 18. As séries v2.0 e F22+F23 da queda vêm da coleta F23, com o mesmo protocolo. O controle sem queda foi coletado nas três versões nesta rodada.

**Cada célula tem p50 / p95 / p99 / pior em ms · quadros acima de 16,7 ms.** São duas rodadas por caso. Os percentis e contagens são a mediana das duas. O pior é o máximo das duas. [Referência F23](queda-ladrilhos.md) · [Quadros F24](https://github.com/raiomarco/gude-gude-editor/blob/0f3a761/bancada/queda/quadros-rampa.jsonl.gz)

### Com queda (16/16 corridas F24)

| Pista | Bolinhas | Câmera | v2.0 | F22+F23 | +F24 |
| --- | ---: | --- | ---: | ---: | ---: |
| Maratona | 0 | Toda | 33,9 / 466,3 / 667,5 / 1.200,5 · 3.580 | 28,6 / 140,1 / 216,4 / 367,3 · 3.377 | 29,6 / 107,4 / 156,7 / 257,5 · 3.423 |
| Maratona | 0 | Segue | 39,6 / 500,7 / 623,9 / 1.013,4 · 3.600 | 30,5 / 135,8 / 204,7 / 342,6 · 3.600 | 32,4 / 143,3 / 230,1 / 392,1 · 3.600 |
| Maratona | 1.000 | Toda | 34,3 / 437,2 / 572 / 1.037,9 · 3.599,5 | 33,6 / 155,3 / 244,9 / 613,9 · 3.599 | 31,7 / 107,4 / 150,7 / 224,1 · 3.595 |
| Maratona | 1.000 | Segue | 30,1 / 388,1 / 488,9 / 884,5 · 3.599 | 29,7 / 139,6 / 217 / 529,3 · 3.598 | 28,8 / 128,3 / 198,1 / 266,8 · 3.598 |
| Longa | 0 | Toda | 41,2 / 307,4 / 391,3 / 533,7 · 2.981 | 41,2 / 130,9 / 223,8 / 376,7 · 2.947 | 41,2 / 111,3 / 185,1 / 362,8 · 2.969 |
| Longa | 0 | Segue | 32,2 / 345,6 / 395 / 621,7 · 3.597 | 30,9 / 98,1 / 221,2 / 398,6 · 3.596 | 33,3 / 105 / 246 / 451,3 · 3.596 |
| Longa | 1.000 | Toda | 47 / 312,1 / 403,1 / 723,2 · 3.497 | 43,4 / 134 / 210,6 / 313,2 · 3.502 | 44,1 / 112,8 / 180,3 / 347,4 · 3.495,5 |
| Longa | 1.000 | Segue | 29,1 / 335,8 / 384,3 / 508,6 · 3.598 | 29,3 / 101,5 / 213,9 / 345,3 · 3.598 | 29,7 / 103,2 / 230,1 / 405,3 · 3.597,5 |

### Sem queda (16/16 corridas F24)

| Pista | Bolinhas | Câmera | v2.0 | F22+F23 | +F24 |
| --- | ---: | --- | ---: | ---: | ---: |
| Maratona | 0 | Parada | 14,6 / 17,6 / 21,6 / 30,2 · 40,5 | 14,5 / 16,4 / 19,1 / 38,3 · 25 | 14,6 / 17,2 / 19,6 / 30,8 · 47 |
| Maratona | 0 | Andando | 17,6 / 35,6 / 42,2 / 53,7 · 333 | 16,5 / 32,6 / 38,9 / 51,7 · 292,5 | 16,8 / 33,9 / 41,3 / 63,4 · 305,5 |
| Maratona | 1.000 | Parada | 24,2 / 28 / 34,4 / 43,5 · 600 | 24,5 / 29,9 / 35,6 / 41,2 · 600 | 24,4 / 28,5 / 31,8 / 45,9 · 600 |
| Maratona | 1.000 | Andando | 15 / 34,4 / 44,8 / 65,1 · 250 | 13,9 / 32,6 / 40,8 / 53,5 · 218 | 14,5 / 33,1 / 42,6 / 57,7 · 231 |
| Longa | 0 | Parada | 5 / 5,7 / 6,4 / 11,8 · 0 | 5,6 / 7 / 7,9 / 11,8 · 0 | 5,3 / 6,8 / 7,4 / 9,1 · 0 |
| Longa | 0 | Andando | 12,3 / 28,5 / 34,2 / 59,4 · 206 | 11,5 / 25,8 / 29 / 43,6 · 180,5 | 10,9 / 25,1 / 28,1 / 42,9 · 176 |
| Longa | 1.000 | Parada | 14,2 / 17,2 / 18,6 / 20,6 · 45,5 | 14,1 / 16,6 / 17,8 / 20,3 · 29 | 14,9 / 17,3 / 18,7 / 21 · 50 |
| Longa | 1.000 | Andando | 12,4 / 27,8 / 31,6 / 46,8 · 200 | 11,2 / 25,1 / 27,8 / 40,9 · 182 | 11 / 24,8 / 26,6 / 40,4 · 169,5 |

Com queda, a F24 baixou o p95 da vista inteira entre 15% e 31% em relação a F22+F23 nas quatro combinações de pista e lotação. Seguindo a frente, o p95 caiu na Maratona com 1.000 bolinhas e subiu nos outros três cenários. Sem queda, as diferenças de p95 entre F22+F23 e F24 ficaram em até 1,4 ms, com oscilação nos dois sentidos.

Na Maratona vazia com a pista toda, o p95 dos quadros que refizeram ladrilhos velhos caiu de 125,5 para 36,5 ms. Seguindo a frente, foi de 19,3 para 20,3 ms. Nessa câmera, o perfil fino já encontrava cerca de 1,2 ms de rampa por ladrilho velho no nível principal.

## Equivalência

**RGBA e SHA-256.** Zero pixels diferentes em 350 quadros da candidata isolada e 626 da combinação, com DPR 1 e 2, câmera fracionária, zoom variável, tremor, corte, fade e controle sem queda. [Dados A/B por quadro](https://github.com/raiomarco/gude-gude-editor/blob/0f3a761/bancada/queda/pixels-rampa.jsonl.gz)

**Ordem dos ladrilhos.** A v2.0 e as duas variantes receberam as mesmas leituras do relógio de desenho. Escala, posição, ordem e estado velho coincidiram em 5.428 quadros entre as duas provas, com 2.291 cópias de ladrilhos velhos. Os tempos da matriz usam o relógio real.

**F21.** A isolada deu `IGUAL` nos 42 casos de física, incluindo 16 com queda. A matriz usa a física da v2.0 para as três variantes. A branch experimental herda `cb94c2d` da F23, que já passou nos 42 casos. A F24 preserva os arquivos de física da respectiva base. As duas variantes reproduziram, cada uma, os 162 quadros da referência independente. [Conferidores F24](https://github.com/raiomarco/gude-gude-editor/blob/0f3a761/bancada/queda/prova-f21-rampa.txt) · [Conferidores F23](https://github.com/raiomarco/gude-gude-editor/blob/0f3a761/bancada/queda/prova-f21-ladrilhos.txt)

## Reprodução

O wrapper apontado por `CHROMIUM` executa `taskset -c 16-17 /usr/bin/chromium "$@"`. `PLAYWRIGHT` pode apontar para a instalação local. Rode a partir de `exp/queda-rampa`.

```sh
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida queda.jsonl --perfil \
  --lados candidata --pistas cima4,longa --repeticoes 2
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida sem-queda.jsonl --perfil --semQueda \
  --lados base,f23,candidata --pistas cima4,longa --quadros 600 --repeticoes 2
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida perfil.jsonl --perfilRampa \
  --lados f23,candidata --pistas cima4 --bolinhas 0 --quadros 120 --repeticoes 2
```

Prova A/B de exemplo (use `base,isolada` para a candidata de um commit).

```sh
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida pixels.jsonl \
  --prova --trilha --cameraFracionaria --orcamentoVariavel --repeticoes 1 \
  --comparar base,candidata --pistas cima4,longa --bolinhas 0 --dpr 1,2 --quadros 96
```

Use os quatro `referencia-6e572f1*.json` de física com `conferir.mjs comparar` e `referencia-6e572f1-queda-pixels.json` com `bancada/queda/pixels.mjs comparar`, ambos da `bancada-2.0-queda` (`2d30ef1`). Para reverter a candidata local, `git revert a632eb9`.
