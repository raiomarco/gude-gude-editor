# Reutiliza o preparo quando a mesma pista recomeça

Uma pista montada guarda as grades e medidas de largada e colisores. Cada mundo cria os próprios corpos na ordem original. A primeira queda copia as grades que o Apocalipse altera.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Node 26.13.1 na CPU 2, Maratona com 1.000 bolinhas, três pares intercalados, dois mundos por processo novo. A mediana do segundo mundo, antes de colocar as bolinhas, caiu de **5.129,2 → 47,8 ms**. O primeiro mundo mediu **5.141,6 → 5.378,2 ms**. Load de cinco minutos de 9,86 a 10,24.

**Prova.** Os 26 casos do conferidor coincidiram com as três referências da v2.0. Nos três cenários de criação, a ordem, os descritores e os snapshots do Rapier coincidiram. Ao derrubar o bloco 2 numa de três corridas da mesma pista, as outras mantiveram chão e colisores e deram a assinatura `01bccf02` no passo 120.

**Reversão.** `git revert bbb064a`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
