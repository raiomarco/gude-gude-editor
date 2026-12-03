# Reaproveita os encaixes ao gerar o código

## Rodada 4 — v2.7

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona. Os formatos de código e as montagens também coincidiram nos 23 casos de dados do editor.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `163a3d0`.

A v2.5 escolhe a menor saída após a leitura de conferência do fluxo aritmético. O PR acelera a busca pelo primeiro encaixe em `ordemDosBlocos`, que os codificadores antigos e o aritmético continuam usando. Aplicação limpa em `codigo.js`. O formato 8 também chama `ordemDosBlocos`.

**A/B em 03/12/2026.** 247,33 → 17,55 ms para gerar o código, redução de 92,9%. 200 peças soltas, sete pares intercalados e dois aquecimentos. Load 1/5/15 min 3,15 / 3,80 / 3,29.

**Prova.** Montagens canônicas de 23 pistas em três configurações e leitura de código antigo fora do campo. Formatos gerados, inclusive o 8 forçado, coincidiram byte a byte. Física e desenho do `d2f2987` byte a byte.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Cada peça guarda o primeiro encaixe com a sequência que já foi escrita. A ordem das peças, a prioridade das pontas e a escolha do formato continuam iguais.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **141,9 → 14,3 ms na geração do código.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,01 / 3,48 / 3,44.

200 peças soltas, dois aquecimentos e sete pares intercalados.

**Prova.** `bancada/editor-f16.mjs igualdade` comparou 22 casos, incluindo oficiais, encaixes concorrentes, formatos antigos, 5 e 6, portais e recusas. Códigos e leituras iguais byte a byte. Montagens canônicas iguais em três configurações por caso.

**Reversão.** `git revert 5711e1d`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
