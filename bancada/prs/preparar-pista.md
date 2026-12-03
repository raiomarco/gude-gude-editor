# Reutiliza o preparo quando a mesma pista recomeça

## Rodada 4 — v2.7

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `73bbd85`.

`refazerCelulas` distribui o custo de reconstrução após corte. `criarMundo` ainda calcula novamente as grades ao recomeçar. O PR guarda a preparação e isola a primeira queda em cada mundo. Conflito em `fisica.js` ao criar o mundo. Narizes, atrito mínimo dos pinos, descritores e fila de células da v2.5 foram preservados.

**A/B em 03/12/2026.** Maratona. Primeiro mundo 4.490 → 4.516 ms. Segundo mundo 4.511 → 48 ms. Três pares de processos novos com dois mundos, 1.000 bolinhas. As amostras e load das criações estão no recibo.

**Prova.** 43 casos de física. Mapa fino, ordem e descritores dos corpos e snapshot do Rapier coincidiram em três pistas. O ensaio de isolamento verificou mundos abertos e novos.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Uma pista montada guarda as grades e medidas de largada e colisores. Cada mundo cria os próprios corpos na ordem original. A primeira queda copia as grades que o Apocalipse altera.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **1º mundo 3.354,9 → 3.213,9 ms, 2º mundo 3.237,4 → 30,8 ms.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,79–3,42 / 3,50–3,65 / 3,44–3,49.

Maratona com 1.000 bolinhas, três pares e dois mundos por processo novo. Criação do mundo antes das bolinhas.

**Prova.** Os 26 casos do conferidor coincidiram com as três referências da v2.0. Nos três cenários de criação, a ordem, os descritores e os snapshots do Rapier coincidiram. Ao derrubar o bloco 2 numa de três corridas da mesma pista, as outras mantiveram chão e colisores e deram a assinatura `01bccf02` no passo 120.

**Reversão.** `git revert bbb064a`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
