# Reutiliza caminhos e imagens no desenho

O Testar guarda os caminhos do chão, das paredes e dos postes. No simples, reaproveita o fundo com a câmera parada. Texturas, atlas e miniaturas prontas também são reutilizados.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 com Vulkan, CPUs 4–11. Maratona com 1.000 bolinhas, câmera aberta, DPR 1, três pares de 45 quadros após 20 de aquecimento. No simples, o custo médio mediano do desenho caiu de **11,66 → 0,92 ms/quadro**. No 3D, mediu **16,09 → 15,97 ms/quadro**. Load de cinco minutos de 8,51 a 10,54 na sessão.

**Prova.** 504 pares de quadros idênticos no simples e no 3D (DPR 1 e 2), com oficiais, portal, Apocalipse e canhões. Mais 16 pares de miniaturas idênticos, incluindo ambos os temas e o cache frio e quente.

**Reversão.** `git revert 7208fd4`. **PR #1.** Sem conflito novo. As três chamadas de miniatura em `editor.js` ficam fora dos trechos que o #1 altera.
