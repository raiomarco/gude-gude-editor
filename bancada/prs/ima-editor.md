# Reaproveita as pontas dos blocos parados durante o arrasto

## Rodada 4 — v2.7

Revalidado na v2.7. Mediana de 3,75 → 0,13 ms por chamada do ímã com 200 peças. Os códigos, as montagens, os três PNGs do arrasto e os fluxos do editor coincidiram.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `d099734`.

As alças laranja escolhem a conexão mais próxima ao editar a Roleta e o Funil 3D. O PR evita reconstruir os candidatos parados do ímã ao arrastar as peças. Aplicação limpa em `editor.js`.

**A/B em 03/12/2026.** 4,085 → 0,145 ms por chamada do ímã, redução de 96,5%. 200 peças soltas, vinte chamadas por amostra e cinco pares. Load1 4,16–4,35.

**Prova.** Três PNGs e estados de arrasto iguais. Fluxos de ler, gerar, Testar, ímã duplo e alça laranja deram os mesmos estados.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

O ímã guarda as pontas e a verificação de quais já estão tomadas. Se um dos blocos parados muda, refaz a lista. A ordem dos candidatos e a escolha do encaixe continuam iguais.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **4,47 → 0,14 ms por chamada do ímã.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,85–3,10 / 3,44–3,47 / 3,43–3,44.

200 peças soltas, dois aquecimentos e cinco pares, sem throttling. Vinte chamadas por amostra.

**Prova.** A mesma sequência de arrasto, encaixe e soltura deu três PNGs idênticos. Os fluxos de abrir, gerar código, testar e arrastar deram os mesmos estados.

**Reversão.** `git revert 2b757ba`. **PR #1.** Sem conflito novo no merge local. O PR #1 já conflita nos imports, na declaração de `IMA` e em três trechos de eventos de ponteiro. O cache fica nas chamadas do ímã durante o arrasto.
