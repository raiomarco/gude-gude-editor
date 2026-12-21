# F139 — filtro por fila de pisos e paredes em `lugaresNoCheckpoint`

Base `d0b95eca` (v2.97), candidata `v297/checkpoint-filas` (`7653e8c2`, só `fisica.js`, +88/−10).

## Por que o filtro nunca descarta um candidato válido

1. **Faixa vertical dos pisos (`noChao`):**
   Em `dentroDoPoligono(x, y, p)`, uma aresta `(pi, pj)` só pode inverter `dentro` quando `(yi > y) !== (yj > y)` e `x < ((xj - xi) * (y - yi)) / (yj - yi) + xi` são ambos verdadeiros. Se qualquer coordenada entre `x, y, xi, yi, xj, yj` for `NaN`, a segunda comparação produz `x < NaN` (`false`) ou `(NaN > y) !== (NaN > y)` (`false`), logo arestas com `NaN` jamais invertem `dentro`. Para coordenadas não-`NaN`, `(yi > y) !== (yj > y)` equivale exatamente a `min(yi, yj) <= y < max(yi, yj)`. Como `y1` e `y2` do piso são obtidos apenas por comparações diretas (`yv < y1`, `yv > y2`) sem aritmética, vale `y1 <= min(yi, yj) <= y < max(yi, yj) <= y2`. Portanto:
   - `y1 < y2` no piso e `y >= y1 && y < y2` no ponto são condições necessárias exatas em IEEE-754 binary64 (inclusive para polígonos degenerados de 0, 1, 2 pontos, 3 colineares, auto-intersectantes, `-0/+0` e `±Infinity`).
   - Na fila, `fy1 = min(ys)` e `fy2 = max(ys)` são o mínimo e o máximo exatos dos 7 valores `y` gerados na fila, então `f.y2 > fy1 && f.y1 <= fy2` também é comparação pura sem erro de arredondamento.

2. **Filtro de paredes por fila (`longeDasParedes`):**
   `longeDasParedes(x, y)` só é avaliada nos pontos `(x, y)` que passaram em `noChao(x, y)` (logo `x, y` não são `NaN`). Seja `[cx1, cx2] × [cy1, cy2]` a caixa exata desses pontos da fila que estão no chão, e `folga = RAIO + ESPESSURA / 2 + 2 = 17.5` (exato em binário), `margem = folga + 1 = 18.5`, `LIM = 2 ** 48`.
   - O filtro só descarta uma parede em X quando `cx1 >= -LIM && cx2 <= LIM` e ambas as pontas `x1, x2` estão em `[-LIM, LIM]` e do mesmo lado de `[cx1 - 18.5, cx2 + 18.5]` (e simetricamente em Y). Qualquer parede ou fila com coordenada fora de `[-2^48, 2^48]`, `±Infinity` ou `NaN` não é descartada e executa o teste original.
   - Quando `|x|, |x1|, |x2| <= 2^48`, temos `|x2 - x1| <= 2^49` e `|x - x1| <= 2^49`, onde `0.5 * ulp(2^49) = 2^-4 = 0.0625 px`. Se o teste original dá `Math.hypot(rx, ry) < 17.5`, então `t` não é `NaN` (logo `0 <= t <= 1`), `|rx| < 17.5 + 1e-12`, e como `17.5` é float64 exato:
     - `|dx - (x2 - x1)| <= 0.0625` e `|fl(t * dx) - t * dx| <= 0.0625` ⇒ `|fl(t * dx) - t * (x2 - x1)| <= 0.125`;
     - `|fl(x - x1) - (x - x1)| <= 0.0625`;
     - `|x - (x1 + t * (x2 - x1))| < 17.5 + 0.125 + 0.0625 + 1e-12 < 17.6876 px`;
     - `bx1 = fl(cx1 - 18.5) <= cx1 - 18.4375 <= x - 18.4375` e `bx2 = fl(cx2 + 18.5) >= cx2 + 18.4375 >= x + 18.4375`.
     Sobra folga comprovada de `0,75 px` acima da soma máxima de todos os erros de arredondamento.
   - As coordenadas `[x, y]` testadas e devolvidas mantêm literalmente `c[0] + nx * k * passoDaFila` e `c[1] + ny * k * passoDaFila` na ordem `[0, 1, -1, 2, -2, 3, -3]`, preservando `Object.is` (inclusive `-0` e `z.dir` não-unitário).

## Resultados verificados em `resultados/`

- `mescla.txt`: 18/18 PRs abertos limpos um a um e nas 2 cadeias máximas de 17 PRs (com `worker-testar` sem `grade-adiada`, e com `grade-adiada` sem `worker-testar`).
- `posicoes.txt`: 22 pistas da bancada (2.425 checkpoints × 30 e 1000 bolinhas) + 15.081 casos sintéticos adversariais = 19.931 chamadas e 2.420.614 coordenadas idênticas por `Object.is`.
- `fisica.txt`: `bancada/conferir.mjs comparar` 57/57 (todos os 8 arquivos `referencia-d0b95ec*.json`).
- `corrida-checkpoint.tsv`: 22/22 pistas largando do checkpoint com 1000 bolinhas × 3600 passos e `assinatura()` idêntica à v2.97.
- `imagem-software.jsonl`, `imagem-rtx.jsonl`, `resumo-imagem.tsv`: 60/60 software e 60/60 RTX (3 pistas × 2D e 3D × DPR 1 × 5 tomadas × semente fixa `123456789`), 1 única variante determinística por cenário, igual no quadro parado no checkpoint e no 1º quadro largando (passo 1).

## Como rodar só a medição de ganho A/B/A′ em máquina folgada

Requisitos no repositório git onde `aud/f139` estiver em checkout:
- Objetos git presentes: `d0b95eca` (base v2.97), `7653e8c2` (`v297/checkpoint-filas`), `origin/pr/worker-testar` (`7bf25bcb`); se usar `F139_EMPILHAR_PREPARO=1`, também `origin/pr/grade-fina`, `origin/pr/preparar-pista` e `origin/pr/grade-laco`.
- Pistas lidas do próprio checkout: `bancada/pistas-estresse/tudo-caro.json`, `bancada/pistas-estresse/canhoes-198.json` e `cima4` de `blocos.js`.
- Node >= 22, `playwright-core` (descoberto em `PLAYWRIGHT_CORE`, `node_modules/playwright-core` ou no runtime do Codex em `~/.cache/codex-runtimes/...`) e um Chromium (`CHROMIUM=/caminho/bin`, `/usr/bin/chromium` no Linux com `xvfb-run`, ou cache `ms-playwright` no macOS/Linux/Windows).

Comandos na raiz de `aud/f139`:

```bash
# No Linux com Xvfb + RTX (ex.: surge folgado, sob carga.sh):
CANDIDATA=7653e8c2 F139_OUT=/tmp/f139-ganho \
  bash bancada/f139/carga.sh ganho "F139 ganho 7 trios" bash bancada/f139/rodar-ganho.sh

# Em máquina dedicada macOS/Linux/Windows (ex.: buck, sem carga.sh do surge):
CANDIDATA=7653e8c2 F139_PERFIL=nativo F139_OUT=/tmp/f139-ganho \
  bash bancada/f139/rodar-ganho.sh

# Opcional — empilhado sobre grade-fina + preparar-pista + grade-laco (onde criarMundo reaproveita montarCelulas):
F139_EMPILHAR_PREPARO=1 CANDIDATA=7653e8c2 F139_PERFIL=nativo F139_OUT=/tmp/f139-ganho-empilhado \
  bash bancada/f139/rodar-ganho.sh
```
