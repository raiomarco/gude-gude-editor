# Reaproveita a montagem ao abrir, gerar e testar uma pista

O editor guarda a montagem completa enquanto nome, tema e blocos forem iguais. A abertura por código passa adiante a montagem da leitura. O Testar também reaproveita a pista montada, e o editor recalcula seus avisos.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 com Vulkan nas CPUs 4–11. Em cinco pares intercalados com 200 peças conectadas, ler e abrir caiu de **21,9 → 15,9 ms** na mediana, sem limitação artificial de CPU. Na sonda funcional, abrir por código passou de **2 → 1** montagem e testar sem mudanças de **2 → 0**. Load de cinco minutos de 8,51 no início da rodada.

**Prova.** `bancada/editor-f16.mjs` conferiu código, leitura e montagem nos 22 casos. Os fluxos de abrir, gerar, testar, mudar e repetir deram o mesmo estado. Três PNGs do arrasto ficaram iguais.

**Reversão.** `git revert 14471a2`. **PR #1.** Cinco conflitos já existem entre o PR #1 local e a v2.0 em `editor.js`. Este commit acrescenta um nome ao bloco de imports que já conflita. As mudanças de arrasto do #1 ficam fora deste patch.
