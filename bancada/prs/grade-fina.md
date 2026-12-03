# Monta a grade fina só onde há pista

Agrupa as células de 15 px em quadrados de 8 × 8 e reaproveita os cruzamentos de cada linha com o contorno. Perto da borda ainda vale a consulta exata. Uma queda recalcula as células afetadas.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **grade na 1ª criação 3.384,2 → 214,5 ms e 43,23 → 6,86 MB, mundo 3.537,2 → 363,5 ms.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,00–3,30 / 3,60–3,65 / 3,47–3,49.

Maratona com 1.000 bolinhas, três pares e dois mundos por processo novo. Criação do mundo antes das bolinhas.

**Prova.** `bancada/conferir.mjs` comparou resumos, contadores e assinaturas nos 26 casos das três referências da v2.0, incluindo o Apocalipse.

**Reversão.** `git revert 6e315fe`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
