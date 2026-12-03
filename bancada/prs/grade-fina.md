# Monta a grade fina só onde há pista

Agrupa as células de 15 px em quadrados de 8 × 8 e reaproveita os cruzamentos de cada linha com o contorno. Perto da borda ainda vale a consulta exata. Uma queda recalcula as células afetadas.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Node 26.13.1 na CPU 2, Maratona com 1.000 bolinhas, três pares intercalados, dois mundos por processo novo. Na primeira criação, a mediana da grade caiu de **4.686,7 → 276,1 ms**, e os vetores passaram de **43,23 → 6,86 MB**. O mundo inteiro antes das bolinhas caiu de 4.880,3 → 471,1 ms. Load de cinco minutos de 9,79 a 9,86.

**Prova.** `bancada/conferir.mjs` comparou resumos, contadores e assinaturas nos 26 casos das três referências da v2.0, incluindo o Apocalipse.

**Reversão.** `git revert 6e315fe`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
