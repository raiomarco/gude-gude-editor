# F143 · A corrida anda com a grade fina pela metade

**Parcial (22/12/2026): física provada, falta fechar o dimensionamento de tempo e a página.**

- Candidata: `v297/grade-vazia` 3d067854, sobre `pr/grade-adiada` 48c5c539. Base das comparações: d0b95eca (v2.97).
- `dados/fisica.tsv`: uma linha por caso e modo (57 casos de `bancada-2.97`). `base`, `cheia`, `nula`, `nunca`, `s1`–`s20` (sorteios) e os controles `mut-*` são do passo 1; `f-cheia`, `f-nunca` e `f21`–`f40` são do commit final. `dados/fisica-contas.tsv` diz quantos passos andaram com a grade vazia, parcial e cheia.
- `dados/ciclos-final.jsonl`: checkpoint, Recomeçar, duas simulações na mesma pista, queda e canhões, comparados com a base a cada passo. `ciclos-mutante.jsonl` é o controle.
- `dados/tempo-abrir.jsonl`: 7 trios A/B/A′. `dados/rodada1-passos-*.jsonl`: custo por passo, com outra carga pesada na máquina.

Os roteiros usam a pasta `/tmp/gude-f143`: `ref` (`bancada-2.97` com `bancada-2.97.patch`), `base` (d0b95eca), `pr` (48c5c539) e `final` (3d067854), extraídas com `git archive`; `modo-final` é `final` com `fisica.js` renomeado para `real.js` e `modo/fisica.js` no lugar.
