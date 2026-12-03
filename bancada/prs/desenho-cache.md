# Reutiliza caminhos e imagens no desenho

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `849d114`.

`liberarDesenho` limpa o estado 3D e `guardarPistaToda` pré-carrega ladrilhos para o modo M. O PR reutiliza o piso 2D com câmera parada e guarda caminhos, atlas e miniaturas. O Testar da v2.5 continua pintando o fundo 2D a cada quadro. Aplicação limpa em `desenho.js`, `editor.js` e `externo.js`. O fechamento inclui os atlas guardados por zoom na rotina `liberarDesenho`.

**A/B em 03/12/2026.** Tempo de desenho no simples 13,83 → 0,81 ms/quadro, redução de 94,1%. No 3D 11,94 → 11,97 ms/quadro, dentro da variação. Maratona inteira, 1.000 bolinhas, DPR 1, 45 quadros e 20 de aquecimento. Três pares com ordem alternada. Load1 6,14–6,37. Uma tomada anterior oscilou no 3D e ficou registrada no recibo.

**Prova.** 384/384 quadros sem queda, 162/162 com queda e 16/16 miniaturas, com cache frio e quente. Três PNGs do arrasto ficaram iguais. O fechamento zerou dois atlas guardados, além de seis ladrilhos fixos, após a prova com zoom móvel.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

O Testar guarda os caminhos do chão, das paredes e dos postes. No simples, reaproveita o fundo com a câmera parada. Texturas, atlas e miniaturas prontas também são reutilizados.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **simples 8,52 → 0,95 ms/quadro, 3d 11,03 → 10,81 ms/quadro.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,43–3,10 / 3,22–3,47 / 3,35–3,44.

Maratona inteira, 1.000 bolinhas e DPR 1. Três pares de 45 quadros depois de 20 de aquecimento.

**Prova.** 504 pares de quadros idênticos no simples e no 3D (DPR 1 e 2), com oficiais, portal, Apocalipse e canhões. Mais 16 pares de miniaturas idênticos, incluindo ambos os temas e o cache frio e quente.

**Reversão.** `git revert 7208fd4`. **PR #1.** Sem conflito novo. As três chamadas de miniatura em `editor.js` ficam fora dos trechos que o #1 altera.
