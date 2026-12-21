# F136 — Grade espacial e índice de pontas no ímã do editor (`imaPara`) na v2.97

Base do jogo: `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b` (v2.97).
Branch do produto (`editor.js`): `v297/ima-grade` (`f221a65ce050296355ebe56923674c9ba3899d0b`).

## Commits em `v297/ima-grade`

1. `8ed1230b3b09cd4df735195557147da2b404580d` — Reaproveita o mapa por id e as pontas livres do grupo movido no ímã
2. `60b5a810dc8ad68b5eebf1dfbdc283b23ef92e7e` — Monta a grade de pontas tomadas sob demanda e memoiza por ponta no ímã
3. `f221a65ce050296355ebe56923674c9ba3899d0b` — Indexa as pontas paradas livres em grade espacial e preserva o desempate

Detalhe crítico de paridade com a v2.97: na 2ª passagem do encaixe duplo original, `conexoesDoBloco` era chamada de novo para `movendo`, fazendo com que `minha === melhor.minha` nunca desse `true` (só filtrava quando `deles === melhor.deles` ou quando ambas as extremidades distavam `< 1` px do par da 1ª passagem). Ao reaproveitar as conexões livres de `movendo`, manter apenas `deles === melhor.deles || (mPerto && hypot(deles - melhor.deles) < 1)` preserva 100% dos avisos `falta` e `ajuste` da v2.97.

## Roteiros de prova (`bancada/f136/roteiros/`)

Todos os roteiros pesados rodam sob `com-carga.sh`, que registra e limpa a própria linha em `~/liderancas/carga.tsv` sob `flock` e recusa iniciar com `load1 > 60`:

- `paridade-ima.mjs`: 1.138 cenários determinísticos (as 3 pistas `tudo-caro`, `cima4`, `canhoes-198` + oficiais `cima1..3`, grupos de 1, 5, 20 e 50 blocos, zooms `0,08..1,0`, perto e longe, empates construídos nos 5 níveis de `(mIdx, qi, ordLado, mi, idx)` na 1ª e na 2ª passagem, encaixe duplo `ajuste`/`falta`, pontas sobrepostas e bordas de grade) + 3 arrastos reais (`pointerdown`/`pointermove`/`pointerup`) no Chromium comparando `rascunho` e `ligacoes` finais. Testado nos 3 commits (`c1`, `c2`, `cand`): 1.138/1.138 e 3/3 iguais em todos.
- `imagem-arrasto.mjs`: hash SHA-256 dos bytes RGBA de `ed-tela` em 5 quadros durante e depois do arrasto, nas 3 pistas, software DPR 1, 5 tomadas intercaladas por pista (0 diferenças).
- `fisica.sh`: `bancada/conferir.mjs comparar` nas 8 referências `referencia-d0b95ec*.json` (57/57 casos iguais) + `desvio-d0b95ec.json` (2/2 iguais).
- `mescla-prs.sh`: mescla limpa com os 15 `origin/pr/*` um a um e na mescla acumulada de todos os 15, validando sintaxe com `node --check`.
- `ganho.sh` / `medir-ganho.mjs` / `resumir.mjs`: medição A/B/A' com 7 trios intercalados (`A,B,A'` nos ímpares e `A',B,A` nos pares) no Chromium sob `xvfb-run` com GPU Vulkan (`RTX 4090`), medindo `imaPara` e um quadro completo de arrasto (`pointermove` + `quadro`) nos 22 casos (`canhoes-198`, `cima4`, `tudo-caro` com 1/20/50 blocos e `cima1` com 1/5 blocos, com e sem encaixe perto). Dados brutos dos 7 trios em `dados/ganho.jsonl` e medianas em `resumo.tsv`.
