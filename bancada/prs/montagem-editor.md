# Indexa encaixes e cruzamentos na montagem

Usa uma grade para achar pontas próximas e exclui caixas distantes antes de conferir cruzamentos. A mesma ordem decide os encaixes e os avisos. As verificações de encontro reaproveitam os vetores entre paredes.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Node 26.13.1 na CPU 2. Montagem sem calcular lados, 200 peças soltas, dois aquecimentos e sete pares intercalados. Mediana de **16,8 → 7,0 ms**. Load de cinco minutos de 10,61.

**Prova.** `bancada/editor-f16.mjs igualdade` conferiu 22 casos, três opções de montagem, os códigos gerados e as leituras. As montagens canônicas coincidiram em todos. Os 26 casos do conferidor também coincidiram com as três referências da v2.0.

**Reversão.** `git revert 733ce2e`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
