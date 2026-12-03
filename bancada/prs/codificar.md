# Reaproveita os encaixes ao gerar o código

Cada peça guarda o primeiro encaixe com a sequência que já foi escrita. A ordem das peças, a prioridade das pontas e a escolha do formato continuam iguais.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Node 26.13.1 na CPU 2. Sonda com 200 peças soltas, dois aquecimentos e sete pares intercalados. Mediana de **267,5 → 25,1 ms** na v2.0. A 1.95 mediu **148,6 ms** na mesma rodada. Load de cinco minutos de 10,57 a 10,61.

**Prova.** `bancada/editor-f16.mjs igualdade` comparou 22 casos, incluindo oficiais, encaixes concorrentes, formatos antigos, 5 e 6, portais e recusas. Códigos e leituras iguais byte a byte. Montagens canônicas iguais em três configurações por caso.

**Reversão.** `git revert 5711e1d`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
