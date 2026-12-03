# Move a física do Testar para um Worker opcional

Com `?worker=1`, o Worker roda os passos e manda à página posições, eventos e o estado que o desenho usa. Se falhar na abertura, o Testar abre na thread principal. Se falhar durante a corrida, o painel oferece Recomeçar na thread principal.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **3D 60,0 → 60,0 FPS e 6,00 → 2,40 ms/quadro na principal, simples 5,20 → 1,00 ms/quadro.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 1,51–2,43 / 2,68–3,22 / 3,13–3,35.

Cima1, 1.000 bolinhas, DPR 1, três rodadas intercaladas de 4 s depois de 2 s de aquecimento. Controle isolado sem Worker no 3D deu 60,0 FPS e 5,90 ms/quadro na principal. Abertura do simples 98,8 → 119,6 ms.

**Prova.** `bancada/worker.mjs` verificou assinaturas iguais em seis casos no Worker e na v2.0, incluindo reinício da Maratona, portais e canhões. Três cenas tiveram PNGs iguais nos dois modos em passos fixos. Os dois caminhos de recuperação foram acionados com falhas induzidas.

**Queda de blocos (F21).** Em `808728d`, o motor do Worker não recebia os cortes. O commit `1b29632` faz a queda respeitar a fila de passos e envia ao desenho a grade de piso, os blocos caídos e o estado de roletas, caixas e bumpers. A referência da v2.0 pura bateu em 84 de 84 quadros, com portal, canhões, funil e Apocalipse no Chromium/Vulkan. O teste também conferiu a posição de um corte entre passos já enfileirados e o reinício com o piso inteiro.

**Reversão.** Remover `worker=1` da URL ou usar `git revert 1b29632 808728d`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
