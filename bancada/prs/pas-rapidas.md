# Reaproveita posições na varredura das pás rápidas

Cada roleta reaproveita as posições lidas neste passo e só mede a distância de quem pode alcançar a pá. Depois de mover uma bolinha, a próxima roleta lê novamente a posição já arredondada pelo Rapier.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **roletas 38,65 → 7,61 ms/passo.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,21–3,54 / 3,69–3,82 / 3,50–3,52.

Medianas do custo médio, 1.000 bolinhas e três pares de 8 s com processos novos.

**Prova.** Assinaturas iguais nos três pares. Os 26 casos do conferidor coincidiram com as três referências da v2.0.

**Reversão.** `git revert e1b018c`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
