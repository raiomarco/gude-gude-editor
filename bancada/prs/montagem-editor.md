# Indexa encaixes e cruzamentos na montagem

Usa uma grade para achar pontas próximas e exclui caixas distantes antes de conferir cruzamentos. A mesma ordem decide os encaixes e os avisos. As verificações de encontro reaproveitam os vetores entre paredes.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **10,1 → 4,0 ms na montagem sem calcular lados.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,01 / 3,48 / 3,44.

200 peças soltas, dois aquecimentos e sete pares intercalados.

**Prova.** `bancada/editor-f16.mjs igualdade` conferiu 22 casos, três opções de montagem, os códigos gerados e as leituras. As montagens canônicas coincidiram em todos. Os 26 casos do conferidor também coincidiram com as três referências da v2.0.

**Reversão.** `git revert 733ce2e`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
