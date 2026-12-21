# Provas da F138 — Recorte em `quadro()` no `editor.js`

Auditoria da branch `v297/quadro-recorte` a partir do upstream v2.97 (`d0b95eca`), em dois commits isolados só em `editor.js`:

1. **(a)** `eab5a82579f96cf016ed8d46f983f85fd1f04eb` — `destacar()`: índice `Map` (`porId` via `WeakMap` em `p`), recorte pela vista `[visX1, visY1, visX2, visY2]` com `folgaDestaque` (com portão para pistas `< 24` blocos ou vista cobrindo `p.caixa`), e cache de `Path2D` por bloco (`WeakMap` em `b`).
2. **(b)** `15edcdcf11c192583f2b9f5ad8fa7f3faa483ec5` — recorte conservador pela vista para faixas de voo e canhões (`dadosDaFaixaDoVoo`, `dadosDosCanhoes` e `folgaCanhao`, com portão quando `cans.length < 4` ou a vista cobre a caixa total dos canhões), gosmas de choque (`caixaDaGosma` + folga da etiqueta `"Choque no ar"`, pulando direto quando `marcados.size === 0`) e marcadores de conexão (`desenharConexao` no escopo de módulo, cache `ocupadas` por `analise.ligacoes`, e portão quando `p.blocos.length < 24` ou a vista cobre `p.caixa`).

## Roteiro de provas (`bancada/f138/`)

- `mescla.sh` — `git merge-tree --write-tree` 1-a-1 e cumulativo com os 15 `origin/pr/*` + `origin/pr/miniatura-cache`.
- `fisica.sh` — `bancada/conferir.mjs comparar` nas 8 referências `bancada/referencia-d0b95ec*.json` (57 casos).
- `provar.mjs imagem` — hash RGBA SHA-256 de `#ed-tela` com `rAF` pausado e relógio fixo em `tudo-caro`, `cima4`, `canhoes-198`, `cima1` e `canhoes-cruzados` (para borda de gosma e varredura), zooms `0.08, 0.1, 0.35, 0.8, 4`, vistas centrada/canto/bordas, sem seleção / 1 bloco / Ctrl+A, durante `arrasto` e `pan`, varreduras 1×1 px de 64 px em borda de canhão e de gosma, perfis `software` e `rtx` nos DPRs 1 e 2, 5 tomadas alternadas por caso.
- `provar.mjs ganho` — `quadro()` cronometrado com `performance.now()` (sem `rAF`, com dreno GPU fora da janela medida antes de aquecer e antes do cronômetro) em 7 trios `A/B/A′` intercalados (ímpares `A,B,A′`, pares `A′,B,A`), Chromium novo por tomada, para `(a)` e `(a)+(b)` separados nas 4 pistas, zooms `perto` (`0.8`), `medio` (`0.35`) e `longe` (vista inteira), sem seleção e Ctrl+A.
- `carga.sh` e `chromium.sh` — registro em `~/liderancas/carga.tsv` sob `flock`, espera se `load1 > 60`, e Chromium em escopo `systemd-run` com `MemoryMax=4G`.
- `resumir.mjs` — consolida os `.jsonl` em tabelas de resumo.

## Resultados medidos (`15edcdcf` / `(a)` `eab5a825`)

- **Mescla (16 ramos):** 16/16 limpas 1-a-1 e cumulativa (`todos=99ef42cc980fd0644bd59c26edf9a982584c1850`), sintaxe JS validada em `editor.js` e `blocos.js`.
- **Física:** 57/57 `IGUAL` nas 8 referências `referencia-d0b95ec*.json` ([mescla-fisica.log](dados/mescla-fisica.log)).
- **Imagem (12.400 hashes):** 0 falhas e 0 divergências da base em todos os 4 perfis ([imagem.jsonl](dados/imagem.jsonl)):
  - `software` DPR 1: 310 casos × 5 tomadas = 1.550 hashes comparados, 0 falhas
  - `software` DPR 2: 310 casos × 5 tomadas = 1.550 hashes comparados, 0 falhas
  - `rtx` DPR 1: 310 casos × 5 tomadas = 1.550 hashes comparados, 0 falhas
  - `rtx` DPR 2: 310 casos × 5 tomadas = 1.550 hashes comparados, 0 falhas

### Ganho `(a)` (`eab5a825`, RTX DPR 1, 7 trios, `load1` 16.5–25.7)

| caso | M med (ms) | B med (ms) | ganho (%) | ruído (%) | fav | load1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| tudo-caro\|perto\|sem | 2.030 | 1.727 | 3.6% | 45.2% | 5/7 | 16.5–25.7 |
| tudo-caro\|perto\|todos | 4.912 | 3.020 | 51.0% | 33.8% | 7/7 | 16.5–25.7 |
| tudo-caro\|medio\|sem | 1.673 | 1.227 | 16.9% | 61.6% | 5/7 | 16.5–25.7 |
| tudo-caro\|medio\|todos | 3.798 | 1.857 | 50.0% | 34.4% | 7/7 | 16.5–25.7 |
| tudo-caro\|longe\|sem | 2.553 | 2.313 | 15.1% | 56.9% | 4/7 | 16.5–25.7 |
| tudo-caro\|longe\|todos | 12.785 | 10.187 | 17.3% | 25.7% | 5/7 | 16.5–25.7 |
| cima4\|perto\|sem | 1.640 | 0.887 | 45.3% | 33.9% | 6/7 | 16.5–25.7 |
| cima4\|perto\|todos | 3.693 | 1.817 | 46.8% | 29.5% | 6/7 | 16.5–25.7 |
| cima4\|medio\|sem | 1.387 | 0.860 | 32.7% | 32.0% | 6/7 | 16.5–25.7 |
| cima4\|medio\|todos | 3.930 | 1.650 | 62.8% | 64.8% | 7/7 | 16.5–25.7 |
| cima4\|longe\|sem | 1.783 | 1.243 | 30.1% | 47.0% | 7/7 | 16.5–25.7 |
| cima4\|longe\|todos | 3.808 | 2.103 | 48.8% | 31.5% | 6/7 | 16.5–25.7 |
| canhoes-198\|perto\|sem | 5.307 | 3.147 | 30.4% | 47.8% | 5/7 | 16.5–25.7 |
| canhoes-198\|perto\|todos | 15.433 | 11.270 | 9.6% | 60.0% | 5/7 | 16.5–25.7 |
| canhoes-198\|medio\|sem | 5.215 | 3.657 | 24.4% | 66.6% | 6/7 | 16.5–25.7 |
| canhoes-198\|medio\|todos | 15.097 | 9.860 | 15.3% | 41.8% | 6/7 | 16.5–25.7 |
| canhoes-198\|longe\|sem | 17.150 | 13.030 | -11.0% | 42.1% | 3/7 | 16.5–25.7 |
| canhoes-198\|longe\|todos | 78.218 | 84.173 | 5.7% | 50.5% | 4/7 | 16.5–25.7 |
| cima1\|perto\|sem | 0.123 | 0.184 | -51.5% | 27.8% | 2/7 | 16.5–25.7 |
| cima1\|perto\|todos | 0.231 | 0.131 | 38.5% | 39.4% | 6/7 | 16.5–25.7 |
| cima1\|medio\|sem | 0.118 | 0.069 | 10.6% | 33.0% | 5/7 | 16.5–25.7 |
| cima1\|medio\|todos | 0.191 | 0.130 | 23.9% | 41.0% | 5/7 | 16.5–25.7 |
| cima1\|longe\|sem | 0.149 | 0.127 | 14.3% | 52.7% | 5/7 | 16.5–25.7 |
| cima1\|longe\|todos | 0.361 | 0.261 | 17.0% | 24.9% | 5/7 | 16.5–25.7 |

### Ganho `(a)+(b)` (`15edcdcf`, RTX DPR 1, 7 trios, `load1` 15.5–21.0)

| caso | M med (ms) | B med (ms) | ganho (%) | ruído (%) | fav | load1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| tudo-caro\|perto\|sem | 2.267 | 0.923 | 52.1% | 40.1% | 7/7 | 15.5–21.0 |
| tudo-caro\|perto\|todos | 5.373 | 1.797 | 62.9% | 23.5% | 7/7 | 15.5–21.0 |
| tudo-caro\|medio\|sem | 1.300 | 0.680 | 52.1% | 54.2% | 7/7 | 15.5–21.0 |
| tudo-caro\|medio\|todos | 3.485 | 1.267 | 62.9% | 13.5% | 7/7 | 15.5–21.0 |
| tudo-caro\|longe\|sem | 2.185 | 1.567 | 19.8% | 43.9% | 5/7 | 15.5–21.0 |
| tudo-caro\|longe\|todos | 12.253 | 8.763 | 29.2% | 26.6% | 6/7 | 15.5–21.0 |
| cima4\|perto\|sem | 1.578 | 0.417 | 68.1% | 22.6% | 7/7 | 15.5–21.0 |
| cima4\|perto\|todos | 3.082 | 1.177 | 71.7% | 22.0% | 6/7 | 15.5–21.0 |
| cima4\|medio\|sem | 1.290 | 0.593 | 57.6% | 32.4% | 6/7 | 15.5–21.0 |
| cima4\|medio\|todos | 3.267 | 0.943 | 68.6% | 30.8% | 7/7 | 15.5–21.0 |
| cima4\|longe\|sem | 1.428 | 0.817 | 46.1% | 26.5% | 6/7 | 15.5–21.0 |
| cima4\|longe\|todos | 3.495 | 2.123 | 50.4% | 26.3% | 7/7 | 15.5–21.0 |
| canhoes-198\|perto\|sem | 4.287 | 0.307 | 92.8% | 57.9% | 7/7 | 15.5–21.0 |
| canhoes-198\|perto\|todos | 12.802 | 0.697 | 94.6% | 19.3% | 7/7 | 15.5–21.0 |
| canhoes-198\|medio\|sem | 4.972 | 0.260 | 94.7% | 40.1% | 7/7 | 15.5–21.0 |
| canhoes-198\|medio\|todos | 11.935 | 1.737 | 88.3% | 21.7% | 7/7 | 15.5–21.0 |
| canhoes-198\|longe\|sem | 13.352 | 13.600 | -11.6% | 19.7% | 2/7 | 15.5–21.0 |
| canhoes-198\|longe\|todos | 77.753 | 72.323 | -8.1% | 24.3% | 3/7 | 15.5–21.0 |
| cima1\|perto\|sem | 0.119 | 0.074 | 37.4% | 40.5% | 6/7 | 15.5–21.0 |
| cima1\|perto\|todos | 0.204 | 0.136 | 26.2% | 20.8% | 4/7 | 15.5–21.0 |
| cima1\|medio\|sem | 0.079 | 0.076 | 6.1% | 27.1% | 5/7 | 15.5–21.0 |
| cima1\|medio\|todos | 0.232 | 0.177 | 21.9% | 59.1% | 4/7 | 15.5–21.0 |
| cima1\|longe\|sem | 0.181 | 0.177 | -9.4% | 10.5% | 3/7 | 15.5–21.0 |
| cima1\|longe\|todos | 0.289 | 0.320 | 4.8% | 10.2% | 4/7 | 15.5–21.0 |
