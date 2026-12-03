# Reutiliza os vetores de leitura do Rapier

## Rodada 4 — v2.7

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `3e90883`.

A v2.5 reaproveita a velocidade anterior ao passo quando os impulsos intermediários permitem, e guarda posições das pás. O PR elimina alocações do wrapper ao ler os vetores restantes e a rotação, com o mesmo Wasm. Conflitos em `fisica.js` na leitura de velocidade, captura do portal e cache das posições das pás. Preservados os três caminhos da v2.5.

**A/B em 03/12/2026.** Cima1 4,64 → 3,87 ms/passo. Maratona 5,34 → 4,53 ms/passo. 1.000 bolinhas, três pares de 480 passos com processos novos por pista. Load1 2,83–3,54.

**Prova.** 43 casos de física, inclusive trilho, nariz e pino da v2.5. O Wasm embutido coincide byte a byte.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Durante o passo da física, usa um só objeto JavaScript para ler posição e velocidade e lê o ângulo direto do retorno do Rapier. O portal usa a velocidade que acabou de ler. O Wasm embutido continua sendo o mesmo.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **cima1 4,77 → 3,93 ms/passo, cima4 9,19 → 4,76 ms/passo.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,34–4,17 / 3,83–4,02 / 3,51–3,56.

Medianas do custo médio, 1.000 bolinhas e três pares de 8 s com processos novos.

**Prova.** `bancada/conferir.mjs` verificou as três referências `referencia-6e572f1*.json`. Os 26 casos tiveram os mesmos resumos, contadores e assinaturas, incluindo portal, canhões e Apocalipse.

**Reversão.** `git revert a250205`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
