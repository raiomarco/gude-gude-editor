# Reaproveita posições na varredura das pás rápidas

## Rodada 3 — v2.5

Base `d2f2987`. **Obsoleto.** Candidata local `104d7ba`. O fork segue em `e1b018c`.

`varrerPasRapidas` na v2.5 já reaproveita posições e exclui bolinhas fora da caixa. Após um golpe, guarda a posição arredondada em f32 para as próximas pás e para o laço pós-passo. O PR original invalidava a posição e pedia outra leitura ao Rapier. Conflito em `fisica.js`. A variante medida conserva `posicoesDoPasso` e acrescenta somente a margem de arredondamento da caixa do PR.

**A/B em 03/12/2026.** Roletas 6,056 → 5,976 ms/passo, 1,3% na mediana dos ganhos. A maior diferença ocorreu no primeiro par e a variação do controle foi maior que o efeito dos dois pares seguintes. 1.000 bolinhas, três pares de 480 passos, processos novos. Load1 2,87–3,30.

**Prova.** 43 casos de física. Os três pares deram a mesma assinatura `bfecf4a7` em Roletas.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Cada roleta reaproveita as posições lidas neste passo e só mede a distância de quem pode alcançar a pá. Depois de mover uma bolinha, a próxima roleta lê novamente a posição já arredondada pelo Rapier.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **roletas 38,65 → 7,61 ms/passo.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,21–3,54 / 3,69–3,82 / 3,50–3,52.

Medianas do custo médio, 1.000 bolinhas e três pares de 8 s com processos novos.

**Prova.** Assinaturas iguais nos três pares. Os 26 casos do conferidor coincidiram com as três referências da v2.0.

**Reversão.** `git revert e1b018c`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
