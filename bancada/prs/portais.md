# Consulta só os portais próximos quando o passo fica na mesma célula

Com oito portais ou mais, a grade lista os candidatos na ordem da pista. Quando o deslocamento atravessa células, vale a lista inteira. O cruzamento, o sentido, a queda dos blocos e o primeiro par válido usam as regras da v2.0.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **10 portais 4,39 → 4,00 ms/passo, 100 portais 7,39 → 4,09 ms/passo.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,65–3,01 / 3,45–3,49 / 3,43–3,44.

Mediana dos p50, cima1 com 1.000 bolinhas. Três pares, 100 passos de aquecimento e 200 medidos.

**Prova.** Os 26 casos das três referências da v2.0 deram as mesmas assinaturas. `bancada/portais-pr.mjs` acrescenta dez provas com a grade ativa, incluindo disputa de portais, primeiro no sentido contrário, ponta, célula negativa, travessia entre células e queda de cada extremidade.

**Reversão.** `git revert 5e1b149`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
