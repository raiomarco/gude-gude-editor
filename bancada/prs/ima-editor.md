# Reaproveita as pontas dos blocos parados durante o arrasto

O ímã guarda as pontas e a verificação de quais já estão tomadas. Se um dos blocos parados muda, refaz a lista. A ordem dos candidatos e a escolha do encaixe continuam iguais.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 com Vulkan, CPUs 4–11. Com 200 peças soltas, cinco pares intercalados de 20 chamadas do ímã após dois aquecimentos. Mediana de **9,41 → 0,36 ms por chamada** sem limitação de CPU. Load de cinco minutos de 11,10 no início da rodada.

**Prova.** A mesma sequência de arrasto, encaixe e soltura deu três PNGs idênticos. Os fluxos de abrir, gerar código, testar e arrastar deram os mesmos estados.

**Reversão.** `git revert 2b757ba`. **PR #1.** Sem conflito novo no merge local. O PR #1 já conflita nos imports, na declaração de `IMA` e em três trechos de eventos de ponteiro. O cache fica nas chamadas do ímã durante o arrasto.
