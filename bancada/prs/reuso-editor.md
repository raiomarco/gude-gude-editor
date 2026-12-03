# Reaproveita a montagem ao abrir, gerar e testar uma pista

## Rodada 4 — v2.7

Revalidado na v2.7. Mediana de 16,5 → 9,9 ms para ler e abrir uma pista de 200 peças. Abrir faz uma montagem em vez de duas e Testar reaproveita a montagem. Os códigos, as montagens, os três PNGs e os fluxos coincidiram.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `93faaa5`.

`lerPista` na v2.5 aceita códigos fora do campo no modo de edição, e o editor faz outra montagem ao abrir. O PR reaproveita a montagem da leitura e confere a chave antes de testar a pista. Conflito em `externo.js`. A abertura mantém `{ paraEditar: true }` e passa a montagem adiante.

**A/B em 03/12/2026.** 18,4 → 9,8 ms para ler e abrir, redução de 46,7%. Montagens ao abrir 2 → 1 e ao Testar 2 → 0. 200 peças conectadas, cinco pares sem throttling. Load 1/5/15 min 4,16 / 4,16 / 3,34.

**Prova.** Montagem e códigos iguais, três PNGs do arrasto e fluxos com estados iguais. Abertura para edição de código legado fora do campo e arrasto da alça laranja conferidos no Chromium.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

O editor guarda a montagem completa enquanto nome, tema e blocos forem iguais. A abertura por código passa adiante a montagem da leitura. O Testar também reaproveita a pista montada, e o editor recalcula seus avisos.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **12,90 → 7,60 ms para ler e abrir.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,85–3,01 / 3,44–3,48 / 3,43–3,44.

200 peças conectadas, dois aquecimentos e cinco pares, sem throttling. Montagens em abrir 2 → 1 e Testar 2 → 0.

**Prova.** `bancada/editor-f16.mjs` conferiu código, leitura e montagem nos 22 casos. Os fluxos de abrir, gerar, testar, mudar e repetir deram o mesmo estado. Três PNGs do arrasto ficaram iguais.

**Reversão.** `git revert 14471a2`. **PR #1.** Cinco conflitos já existem entre o PR #1 local e a v2.0 em `editor.js`. Este commit acrescenta um nome ao bloco de imports que já conflita. As mudanças de arrasto do #1 ficam fora deste patch.
