# Reaproveita os encaixes ao gerar o código

Cada peça guarda o primeiro encaixe com a sequência que já foi escrita. A ordem das peças, a prioridade das pontas e a escolha do formato continuam iguais.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **141,9 → 14,3 ms na geração do código.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,01 / 3,48 / 3,44.

200 peças soltas, dois aquecimentos e sete pares intercalados.

**Prova.** `bancada/editor-f16.mjs igualdade` comparou 22 casos, incluindo oficiais, encaixes concorrentes, formatos antigos, 5 e 6, portais e recusas. Códigos e leituras iguais byte a byte. Montagens canônicas iguais em três configurações por caso.

**Reversão.** `git revert 5711e1d`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
