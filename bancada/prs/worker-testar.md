# Move a física do Testar para um Worker opcional

## Rodada 4 — v2.7

**Ganha FPS no 3D e empata em FPS no simples.** O Worker reduz o trabalho na thread principal nos dois visuais.

| Visual | FPS | P95 na thread principal (ms) |
| --- | --- | --- |
| 3D | 29,2 → 22,5 → 39,8 | 47,2 → 60,6 → 26,8 |
| Simples | 59,8 → 59,1 → 60,0 | 16,9 → 16,9 → 2,2 |

Cada linha mostra v2.7 (`0741412`) → PR isolado (`5047756`) com Worker desligado → mesmo PR com Worker ligado. Medi no surge (i9-13980HX, RTX 4090 Laptop), com Chromium 157.0.8103.38 em ANGLE/Vulkan numa janela X11 (Xvfb), CPUs 4–11 e limite de 4 GiB. A coleta rodou no Node 26.13.1 na CPU 2. Três rodadas intercaladas pelo Testar, 2 s de aquecimento e 8 s de coleta na Maratona inteira, 1.000 bolinhas e DPR 1.

No headless da bancada, o Chromium compunha o Canvas 2D em software. Isso alterava o custo do desenho e ampliava o ganho aparente de FPS. Na janela, a composição passou pela GPU. Os números das versões anteriores abaixo são o histórico headless. O protocolo e as amostras em janela estão em `bancada/janela/` na branch `med/janela`.

Em outro teste, na integração otimizada com DPR 2 e no mesmo cenário 3D, a v2.7 fez 23,8 FPS, o otimizado com física na principal fez 25,4 e o otimizado com Worker fez 39,2.

As assinaturas do Testar, os pixels em passos fixos e as duas recuperações do Worker passaram. O Worker reproduziu 84 quadros com queda. Os códigos, as montagens e os três PNGs do arrasto também coincidiram com a v2.7. Amostras em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `1edac0c`.

No `externo.js` da v2.5, o laço do Testar chama `passo(sim)` na thread principal. O PR continua oferecendo Worker opcional e preserva os cortes na fila. Conflito nos imports de `externo.js`, preservando as quatro faixas e o Worker. Os dois commits foram reaplicados.

**A/B em 03/12/2026.** Trabalho da principal no simples 4,60 → 0,40 ms/quadro, no 3D 6,50 → 2,00 ms/quadro. Os dois modos sustentaram 60 FPS. Cima1, 1.000 bolinhas, DPR 1, três pares de 4 s após 2 s de aquecimento. O tempo de abertura simples foi 99,9 → 125,6 ms.

**Prova.** Seis casos de retratos e assinaturas, incluindo canhões, portais e reinício. 84/84 quadros com queda, com ordem do corte na fila e isolamento ao reiniciar. A recuperação na abertura e pelo botão Recomeçar foi exercitada com falhas induzidas.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Com `?worker=1`, o Worker roda os passos e manda à página posições, eventos e o estado que o desenho usa. Se falhar na abertura, o Testar abre na thread principal. Se falhar durante a corrida, o painel oferece Recomeçar na thread principal.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **3D 60,0 → 60,0 FPS e 6,00 → 2,40 ms/quadro na principal, simples 5,20 → 1,00 ms/quadro.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 1,51–2,43 / 2,68–3,22 / 3,13–3,35.

Cima1, 1.000 bolinhas, DPR 1, três rodadas intercaladas de 4 s depois de 2 s de aquecimento. Controle isolado sem Worker no 3D deu 60,0 FPS e 5,90 ms/quadro na principal. Abertura do simples 98,8 → 119,6 ms.

**Prova.** `bancada/worker.mjs` verificou assinaturas iguais em seis casos no Worker e na v2.0, incluindo reinício da Maratona, portais e canhões. Três cenas tiveram PNGs iguais nos dois modos em passos fixos. Os dois caminhos de recuperação foram acionados com falhas induzidas.

**Queda de blocos (F21).** Em `808728d`, o motor do Worker não recebia os cortes. O commit `1b29632` faz a queda respeitar a fila de passos e envia ao desenho a grade de piso, os blocos caídos e o estado de roletas, caixas e bumpers. A referência da v2.0 pura bateu em 84 de 84 quadros, com portal, canhões, funil e Apocalipse no Chromium/Vulkan. O teste também conferiu a posição de um corte entre passos já enfileirados e o reinício com o piso inteiro.

**Reversão.** Remover `worker=1` da URL ou usar `git revert 1b29632 808728d`. **PR 1.** Sem conflito novo. O PR 1 local já conflita com a v2.0 em `editor.js`.
