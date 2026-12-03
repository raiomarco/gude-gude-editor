# Indexa encaixes e cruzamentos na montagem

## Rodada 4 — v2.7

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona. As montagens e os códigos também coincidiram em 23 casos de dados do editor.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `a422b5f`.

`formasSeTocam` ganhou a medição de profundidade do encosto e o Final entra nos encontros. O PR filtra pontas e caixas distantes e guarda os vetores, mantendo a mesma checagem final. Conflito em `blocos.js` na verificação de formas. O filtro de caixas conserva `fundoDoEncontro` e os 10 px de folga.

**A/B em 03/12/2026.** 10,42 → 4,08 ms na montagem sem calcular lados, redução de 60,9%. 200 peças soltas, sete pares e dois aquecimentos, Node na CPU 2. Load 1/5/15 min 3,15 / 3,80 / 3,29.

**Prova.** 43 casos de física, três configurações de montagem em 23 pistas e códigos iguais, inclusive formato 8. Três PNGs do arrasto iguais.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Usa uma grade para achar pontas próximas e exclui caixas distantes antes de conferir cruzamentos. A mesma ordem decide os encaixes e os avisos. As verificações de encontro reaproveitam os vetores entre paredes.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **10,1 → 4,0 ms na montagem sem calcular lados.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,01 / 3,48 / 3,44.

200 peças soltas, dois aquecimentos e sete pares intercalados.

**Prova.** `bancada/editor-f16.mjs igualdade` conferiu 22 casos, três opções de montagem, os códigos gerados e as leituras. As montagens canônicas coincidiram em todos. Os 26 casos do conferidor também coincidiram com as três referências da v2.0.

**Reversão.** `git revert 733ce2e`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
