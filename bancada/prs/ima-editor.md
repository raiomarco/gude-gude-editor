# Reaproveita as pontas dos blocos parados durante o arrasto

O ímã guarda as pontas e a verificação de quais já estão tomadas. Se um dos blocos parados muda, refaz a lista. A ordem dos candidatos e a escolha do encaixe continuam iguais.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **4,47 → 0,14 ms por chamada do ímã.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,85–3,10 / 3,44–3,47 / 3,43–3,44.

200 peças soltas, dois aquecimentos e cinco pares, sem throttling. Vinte chamadas por amostra.

**Prova.** A mesma sequência de arrasto, encaixe e soltura deu três PNGs idênticos. Os fluxos de abrir, gerar código, testar e arrastar deram os mesmos estados.

**Reversão.** `git revert 2b757ba`. **PR #1.** Sem conflito novo no merge local. O PR #1 já conflita nos imports, na declaração de `IMA` e em três trechos de eventos de ponteiro. O cache fica nas chamadas do ímã durante o arrasto.
