# Recorta o borrado da sombra na queda de blocos

## Rodada 4 — v2.7

**Empate prático nas duas vistas.** Na pista toda, o p95 do desenho foi de 61,0 → 59,4 ms. Seguindo a frente, 15,0 → 10,9 ms. Nas duas vistas, houve pares em que o PR ganhou e pares em que perdeu.

Medi no surge (i9-13980HX, RTX 4090 Laptop), com Chromium 157.0.8103.38 em ANGLE/Vulkan numa janela X11 (Xvfb), CPUs 4–11 e limite de 4 GiB. A coleta rodou no Node 26.13.1 na CPU 2. Três pares intercalados de v2.7 (`0741412`) → PR 3 isolado na Maratona, 1.000 bolinhas, 3D, 1.280 × 720, DPR 1. Um desenho por passo em lotes, 180 quadros após o primeiro ganhador e 20 de aquecimento. A câmera que segue a frente usa zoom de 0,55×. Os cortes vêm do agendador da bancada.

No headless da bancada, o Chromium compunha o Canvas 2D em software. Isso mudava o custo do desenho e inflava os tempos da queda. Na janela, a composição passou pela GPU. A mesma rodada headless tinha dado 548,3 → 175,9 ms na pista toda e 496,4 → 121,4 ms seguindo a frente. Os números das versões anteriores abaixo são o histórico headless. O protocolo e as amostras em janela estão em `bancada/janela/` na branch `med/janela`.

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `7051bde`.

A grade em `caiuComOBloco` evita percorrer todos os blocos ao desenhar uma queda. O PR reduz a área apagada no canvas grande da sombra em `tirarBlocoDoDesenho`. São operações distintas. Aplicação limpa em `desenho.js`.

**A/B em 03/12/2026.** p95 do desenho na Maratona, 1.000 bolinhas, DPR 1. Toda 324,2 → 112,6 ms. Segue 312,8 → 79,0 ms. Dois pares por câmera, 180 quadros por amostra após o primeiro ganhador, 20 quadros de aquecimento. Load1 3,31–7,82.

**Prova.** 162/162 quadros com queda e 96/96 sem queda em DPR 1 e 2. Física do `d2f2987` byte a byte.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **p95 do desenho, toda 228,0 → 93,4 ms, segue 243,2 → 85,0 ms.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 1,57–3,72 / 1,89–2,79 / 2,28–3,13.

3D, Maratona, 1.000 bolinhas, 1.280 × 720, DPR 1, dois pares de 3.600 quadros por vista, 20 quadros de aquecimento. Um desenho por passo, com pausa do navegador a cada 300 passos. O agendador de queda é uma hipótese sobre o corrida.js fechado.

Cópia isolada da sombra, mediana em ms, em 15 cortes na cima1 e 60 nas demais (cima1 124,8 → 52,8, cima4 234,3 → 23,4, longa 149,1 → 13,7, diagonal 160,0 → 8,2). Os 195 cortes deram zero pixels diferentes na camada isolada.

> Os resultados a seguir são da campanha de desenvolvimento.

Candidata local **`c6d4a33`**, um commit em cima da v2.0 (`6e572f1`). O recorte limita a área temporária do borrado e mantém os três apagamentos originais.

## O que trava

O apagamento combina `destination-out` e `filter: blur()` no canvas da sombra do cenário. O Chromium grava os comandos rapidamente e paga pela camada filtrada quando a copia para a tela. O Blink usa os limites do clipe para registrar a área alterada quando há filtro. [Código do Chromium](https://chromium.googlesource.com/chromium/src/+/8e12d2c62671c1c8a4002dff6a6e7fdbd1f3a97d/third_party/blink/renderer/modules/canvas/canvas2d/base_rendering_context_2d.h)

O recorte termina depois do bloco, com folga para o traço mais grosso e o borrado. Os limites usam coordenadas inteiras do canvas. Os ensaios com recorte justo e margens de 3σ, 6σ e 12σ mudaram os mesmos pixels de alfa na Maratona. Fixar apenas o eixo X ainda mudou 16 pixels no corte do passo 209. Fixar os dois eixos na origem da camada preservou todos os pixels nessas amostras.

| Pista | Canvas da sombra | Cortes | Mediana da cópia isolada, ms |
|---|---:|---:|---:|
| Circuito Espacial | 2.208 × 2.870 | 15 | 206,3 → 80,5 |
| Maratona | 2.571 × 3.501 | 60 | 363,4 → 51,6 |
| Longa | 3.154 × 2.854 | 60 | 337,8 → 47,5 |
| Diagonal | 3.000 × 3.000 | 60 | 348,6 → 34,2 |

A cópia isolada mede a transferência da camada pós-apagamento para um canvas de leitura no mesmo navegador. O quadro completo usa o canvas acelerado da tela.

## Bancada local

Surge, i9-13980HX, RTX 4090 Laptop, Chromium 157.0.8103.38 com ANGLE/Vulkan. CDP confirmou Canvas 2D, rasterização e composição por GPU. Chromium nas CPUs 16–17 e coleta no Node 26.13.1 na CPU 18.

Há um quadro 3D por passo de 1/60 s, em 1.280 × 720, DPR 1. A bancada renderiza cada câmera em um caso próprio. O tempo mede a chamada do desenho e inclui o trabalho que o Chromium força dentro dela. A câmera próxima aponta para o próximo bloco da frente, com zoom 0,55. Circuito Espacial (`cima1`, 15 cortes) representa uma pista curta para comparação.

O agendador da R3 é uma **suposição sobre o `corrida.js` fechado**. Os cortes seguem a ordem dos encaixes ao longo de 60 s de simulação e preservam o Final. O trecho medido começa no primeiro vencedor nas corridas com bolinhas e no passo 300 nas vazias.

### Comparação do minuto

Em milissegundos, com 3.600 quadros por versão e rodada. P95 e p99 são as medianas por rodada e o pior quadro é o máximo observado. Cada linha usa pares A/B concluídos.

A coleta foi interrompida após 36 das 96 corridas planejadas. A Longa com 1.000 bolinhas e parte das repetições ficaram pendentes. [Tempos de cada quadro nas corridas concluídas](https://github.com/raiomarco/gude-gude-editor/blob/eee6abc/bancada/queda/quadros-sombra.jsonl.gz)

<!-- tabela-tempos:inicio -->

| Pista | Bolinhas | Câmera | Pares | p95 | p99 | Pior quadro |
|---|---:|---|---:|---:|---:|---:|
| Maratona | 0 | Toda | 2 | 466,4 → 210,5 | 667,5 → 337,6 | 1.200,5 → 663,7 |
| Maratona | 0 | Segue | 2 | 500,6 → 245,9 | 623,9 → 466,8 | 1.013,4 → 3.272,1 |
| Maratona | 1000 | Toda | 2 | 437,2 → 176,9 | 572,0 → 277,6 | 1.037,9 → 442,5 |
| Maratona | 1000 | Segue | 1 | 423,7 → 156,8 | 556,9 → 262,6 | 884,5 → 477,3 |
| Longa | 0 | Toda | 1 | 325,0 → 152,1 | 415,6 → 254,1 | 533,7 → 371,9 |
| Longa | 0 | Segue | 1 | 362,4 → 127,6 | 414,5 → 257,1 | 621,7 → 387,3 |
| Diagonal | 0 | Toda | 1 | 312,0 → 46,9 | 343,2 → 230,8 | 446,1 → 328,4 |
| Diagonal | 0 | Segue | 1 | 357,2 → 76,2 | 429,8 → 286,4 | 1.012,2 → 508,2 |
| Diagonal | 1000 | Toda | 1 | 332,0 → 61,1 | 438,5 → 252,6 | 621,4 → 355,6 |
| Diagonal | 1000 | Segue | 1 | 362,0 → 94,6 | 450,1 → 281,7 | 1.010,2 → 404,0 |
| Circuito Espacial | 0 | Toda | 1 | 46,1 → 35,0 | 154,8 → 96,0 | 6.087,6 → 2.213,3 |
| Circuito Espacial | 0 | Segue | 1 | 53,5 → 72,9 | 141,1 → 178,1 | 4.305,1 → 1.002,3 |
| Circuito Espacial | 1000 | Toda | 1 | 52,7 → 47,4 | 100,7 → 82,0 | 839,4 → 923,5 |
| Circuito Espacial | 1000 | Segue | 1 | 44,0 → 23,5 | 101,4 → 43,9 | 746,2 → 182,6 |

<!-- tabela-tempos:fim -->

Na primeira rodada da Maratona vazia, vista inteira, a composição da sombra nos 275 cortes caiu de 376,2 para 106,4 ms de mediana. Entre cortes, a mediana arredondou a 0,0 ms nos dois lados. No pior quadro original, a cópia da sombra levou 709,6 ms e os ladrilhos, 359 ms. [Resumo por rodada e fase](https://github.com/raiomarco/gude-gude-editor/blob/eee6abc/bancada/queda/cadencia-sombra.jsonl)

Na vista que segue a frente, essa rodada teve um pico de 3.272,1 ms na candidata, entre cortes. A chamada dos ladrilhos tomou 3.214,9 ms nesse quadro. A execução no surge dividiu a GPU com outras medições e o processo registrou a carga do host em cada caso.

### Prova de equivalência

**RGBA.** Zero pixels diferentes em 388 quadros com 1.000 bolinhas, nas quatro pistas, nas duas câmeras e em DPR 1 e 2. As comparações fixam simulação, interpolação, câmera, relógio do desenho e orçamento dos ladrilhos. A amostra cobre tremor, corte, fade e o quadro após o fade. [Pixels por quadro](https://github.com/raiomarco/gude-gude-editor/blob/eee6abc/bancada/queda/pixels-sombra.jsonl)

No teste isolado da sombra, os primeiros 60 cortes de cada pista grande e os 15 da curta deram zero pixels diferentes. Também passaram 33 cortes de um visual alternativo com plataforma de 78 px, inclinação gráfica lateral negativa e luz a 227°. [Leituras da camada e ensaios de recorte](https://github.com/raiomarco/gude-gude-editor/blob/eee6abc/bancada/queda/perfil-recorte-sombra.json)

**Provas independentes.** Os 162 quadros da F21 (`9e2a371`) também bateram. Na física, passaram os 26 casos das três referências da v2.0 e os 16 casos da F21 com queda. A branch `pr/queda-sombra` parte de `6e572f1` e o commit modifica só `desenho.js`.

### Reprodução

`CHROMIUM` aponta para um executável que chama `taskset -c 16-17 /usr/bin/chromium "$@"`. `PLAYWRIGHT` pode indicar a instalação local. Rode no topo da branch de bancada, que carrega a física de `6e572f1` para os dois lados.

```sh
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida quadros.jsonl --perfil
taskset -c 18 node bancada/queda/resumir-cadencia-sombra.mjs quadros.jsonl
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida sombra.jsonl --camada --quadros 60 --repeticoes 1
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida pixels.jsonl --prova --dpr 1,2 --bolinhas 1000 --repeticoes 1 --pistas cima1,cima4 --quadros 480
taskset -c 18 node bancada/queda/cadencia-sombra.mjs --saida pixels.jsonl --prova --dpr 1,2 --bolinhas 1000 --repeticoes 1 --pistas longa,diagonal --quadros 140 --janelas
```

Para retomar a matriz, extraia `quadros-sombra.jsonl.gz` para `quadros.jsonl` e acrescente `--retomar` ao primeiro comando.

Para conferir física, rode `bancada/conferir.mjs comparar` com a candidata e as três referências `referencia-6e572f1*.json` de `bancada-2.0`, além de `referencia-6e572f1-queda.json` com o conferidor F21 (`9e2a371`).

## Reversão

`git revert c6d4a33` restaura o apagamento da v2.0.
