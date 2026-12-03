# Consulta só os portais próximos quando o passo fica na mesma célula

Com oito portais ou mais, a grade lista os candidatos na ordem da pista. Quando o deslocamento atravessa células, vale a lista inteira. O cruzamento, o sentido, a queda dos blocos e o primeiro par válido usam as regras da v2.0.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Node 26.13.1 na CPU 2. Cima1 com 1.000 bolinhas, três pares intercalados, 100 passos de aquecimento e 200 medidos por lado. Com 100 portais sintéticos distantes e sem travessia, a mediana dos p50 de passo caiu de **13,03 → 6,19 ms**. Com 10, mediu **6,93 → 6,21 ms**. Load de cinco minutos de 10,24 a 10,57.

**Prova.** Os 26 casos das três referências da v2.0 deram as mesmas assinaturas. `bancada/portais-pr.mjs` acrescenta dez provas com a grade ativa, incluindo disputa de portais, primeiro no sentido contrário, ponta, célula negativa, travessia entre células e queda de cada extremidade.

**Reversão.** `git revert 5e1b149`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
