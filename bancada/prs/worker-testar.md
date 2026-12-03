# Move a física do Testar para um Worker opcional

Com `?worker=1`, o Worker roda os passos e manda à página posições, eventos e o estado que o desenho usa. Se falhar na abertura, o Testar abre na thread principal. Se falhar durante a corrida, o painel oferece Recomeçar na thread principal.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 com Vulkan, CPUs 4–11. Cima1 com 1.000 bolinhas, DPR 1, três pares intercalados de 4 s e um controle do próprio patch sem Worker. No 3D, a mediana foi de **54,2 → 60,0 FPS** e **8,5 → 2,7 ms** de trabalho mediano por quadro na thread principal. No simples, de **6,2 → 0,6 ms**, com 60 FPS dos dois lados. A abertura do simples passou de 143 → 204 ms. Load de cinco minutos de 9,94 a 10,50.

**Prova.** `bancada/worker.mjs` verificou assinaturas iguais em seis casos no Worker e na v2.0, incluindo reinício da Maratona, portais e canhões. Três cenas tiveram PNGs iguais nos dois modos em passos fixos. Os dois caminhos de recuperação foram acionados com falhas induzidas.

**Queda de blocos (F21).** Em `808728d`, o motor do Worker não recebia os cortes. O commit `1b29632` faz a queda respeitar a fila de passos e envia ao desenho a grade de piso, os blocos caídos e o estado de roletas, caixas e bumpers. A referência da v2.0 pura bateu em 84 de 84 quadros, com portal, canhões, funil e Apocalipse no Chromium/Vulkan. O teste também conferiu a posição de um corte entre passos já enfileirados e o reinício com o piso inteiro.

**Reversão.** Remover `worker=1` da URL ou usar `git revert 1b29632 808728d`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
