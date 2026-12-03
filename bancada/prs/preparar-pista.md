# Reutiliza o preparo quando a mesma pista recomeça

Uma pista montada guarda as grades e medidas de largada e colisores. Cada mundo cria os próprios corpos na ordem original. A primeira queda copia as grades que o Apocalipse altera.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **1º mundo 3.354,9 → 3.213,9 ms, 2º mundo 3.237,4 → 30,8 ms.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,79–3,42 / 3,50–3,65 / 3,44–3,49.

Maratona com 1.000 bolinhas, três pares e dois mundos por processo novo. Criação do mundo antes das bolinhas.

**Prova.** Os 26 casos do conferidor coincidiram com as três referências da v2.0. Nos três cenários de criação, a ordem, os descritores e os snapshots do Rapier coincidiram. Ao derrubar o bloco 2 numa de três corridas da mesma pista, as outras mantiveram chão e colisores e deram a assinatura `01bccf02` no passo 120.

**Reversão.** `git revert bbb064a`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
