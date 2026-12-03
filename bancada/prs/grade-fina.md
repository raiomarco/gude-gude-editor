# Monta a grade fina só onde há pista

## Rodada 4 — v2.7

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `df90801`.

A v2.5 amortiza a reconstrução depois de cortar um bloco. `montarCelulas` ainda preenche um retângulo denso. O PR reduz o mapa inicial e reaproveita os cruzamentos no contorno. Conflito em `fisica.js`. A invalidação mantém a consulta exata imediata e a fila de até 250 células por passo, com armazenamento esparso.

**A/B em 03/12/2026.** Maratona. Grade inicial 3.474 → 199 ms e 43,23 → 6,85 MB. Primeiro mundo 3.646 → 362 ms. Três pares de processos novos com dois mundos, 1.000 bolinhas. Load1 do lote 4,49–5,08 nos limites da coleta.

**Prova.** 43 casos de física. Mapa fino completo, criação de corpos e snapshot do Rapier coincidiram na Maratona, na Diagonal e na pista de peças da v2.5.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Agrupa as células de 15 px em quadrados de 8 × 8 e reaproveita os cruzamentos de cada linha com o contorno. Perto da borda ainda vale a consulta exata. Uma queda recalcula as células afetadas.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **grade na 1ª criação 3.384,2 → 214,5 ms e 43,23 → 6,86 MB, mundo 3.537,2 → 363,5 ms.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,00–3,30 / 3,60–3,65 / 3,47–3,49.

Maratona com 1.000 bolinhas, três pares e dois mundos por processo novo. Criação do mundo antes das bolinhas.

**Prova.** `bancada/conferir.mjs` comparou resumos, contadores e assinaturas nos 26 casos das três referências da v2.0, incluindo o Apocalipse.

**Reversão.** `git revert 6e315fe`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
