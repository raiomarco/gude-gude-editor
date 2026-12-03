# Reaproveita a montagem ao abrir, gerar e testar uma pista

O editor guarda a montagem completa enquanto nome, tema e blocos forem iguais. A abertura por código passa adiante a montagem da leitura. O Testar também reaproveita a pista montada, e o editor recalcula seus avisos.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **12,90 → 7,60 ms para ler e abrir.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,85–3,01 / 3,44–3,48 / 3,43–3,44.

200 peças conectadas, dois aquecimentos e cinco pares, sem throttling. Montagens em abrir 2 → 1 e Testar 2 → 0.

**Prova.** `bancada/editor-f16.mjs` conferiu código, leitura e montagem nos 22 casos. Os fluxos de abrir, gerar, testar, mudar e repetir deram o mesmo estado. Três PNGs do arrasto ficaram iguais.

**Reversão.** `git revert 14471a2`. **PR #1.** Cinco conflitos já existem entre o PR #1 local e a v2.0 em `editor.js`. Este commit acrescenta um nome ao bloco de imports que já conflita. As mudanças de arrasto do #1 ficam fora deste patch.
