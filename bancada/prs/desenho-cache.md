# Reutiliza caminhos e imagens no desenho

O Testar guarda os caminhos do chão, das paredes e dos postes. No simples, reaproveita o fundo com a câmera parada. Texturas, atlas e miniaturas prontas também são reutilizados.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **simples 8,52 → 0,95 ms/quadro, 3d 11,03 → 10,81 ms/quadro.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,43–3,10 / 3,22–3,47 / 3,35–3,44.

Maratona inteira, 1.000 bolinhas e DPR 1. Três pares de 45 quadros depois de 20 de aquecimento.

**Prova.** 504 pares de quadros idênticos no simples e no 3D (DPR 1 e 2), com oficiais, portal, Apocalipse e canhões. Mais 16 pares de miniaturas idênticos, incluindo ambos os temas e o cache frio e quente.

**Reversão.** `git revert 7208fd4`. **PR #1.** Sem conflito novo. As três chamadas de miniatura em `editor.js` ficam fora dos trechos que o #1 altera.
