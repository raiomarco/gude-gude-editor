# Reaproveita posições na varredura das pás rápidas

Cada roleta reaproveita as posições lidas neste passo e só mede a distância de quem pode alcançar a pá. Depois de mover uma bolinha, a próxima roleta lê novamente a posição já arredondada pelo Rapier.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Node 26.13.1 na CPU 2. Pista sintética de estresse `roletas`, 1.000 bolinhas, três pares intercalados de 8 s em processos novos. Mediana do custo médio de **50,22 → 10,88 ms/passo**. Load de cinco minutos de 9,79 a 10,02.

**Prova.** Assinaturas iguais nos três pares. Os 26 casos do conferidor coincidiram com as três referências da v2.0.

**Reversão.** `git revert e1b018c`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
