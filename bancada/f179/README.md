# F179 — Tecla segurada nas barras do painel (`<input type="range">`)

Provas da branch `v297/tecla-barra` (`60891157`) sobre `379823d9` (`origin/pr/tecla-segurada`), comparada à `v2.97` (`d0b95eca`).

## Arquivos

- `arvores.mjs` — extrai `V` (`d0b95eca`), `B` (`379823d9`), `C` (`v297/tecla-barra`) e os controles com erro plantado `E1`–`E5` para `arvores/` (ignorado pelo git).
- `dom.mjs`, `tela.mjs`, `normal.mjs`, `pistas.mjs` — DOM/canvas em Node com `document.activeElement`, `focus`/`blur`, `matches`/`closest` e 3 pistas sintéticas (`todos-blocos-fechado`, `todos-blocos-juncao`, `encaixe-meio`) cobrindo todos os 25 tipos de bloco.
- `dirigido.mjs` — contagem 61 vs 16 (`turbo.comprimento`), desfazer passo a passo, `giro`, encaixe no meio da repetição e varredura exaustiva dos 25 tipos de bloco e 62 parâmetros de barra nas 8 teclas (`Arrow*`, `PageUp/Down`, `Home`, `End`).
- `simular.mjs` e `prova.mjs` — 330 sequências sorteadas em Node contra `v2.97` em 15 pistas (`rascunho`, `analise`, `historico`/`refeitos`/`fotoAtual`, `avisos`, `painel`, `foco`, `setas`, `ancora`, `tela`).
- `antigas.mjs` — reexecuta as provas antigas da tecla segurada (`p174/f149` e `p174/f151`) apontando a candidata para `v297/tecla-barra`.
- `chrome-comum.mjs`, `chrome-ordem.mjs`, `chrome-imagem.mjs`, `chrome-tempo.mjs` — provas no Chrome sem janela (`Chromium 159.0.8154.58`, software): ordem real de eventos, igualdade pixel a pixel (`V`, `C`, `V2`, `X`) e tempo pós-`keyup` em 1x e 4x.
- `resumo.mjs` — agrega os `.jsonl` em `dados-medida/`.

## Resumo dos resultados

- **Dirigido (`dirigido.jsonl`)**: `cima1` `turbo.comprimento` 61 → 16 montagens (62 passos idênticos no Ctrl+Z passo a passo, foco mantido); varredura dos 25 tipos e 62 parâmetros idêntica à `v2.97`; `E2`, `E3`, `E4` e `E5` acusados.
- **Sorteio Node (`prova-c.jsonl`)**: 330 sequências em 15 pistas (16.428 linhas, 6.208 repetições de barra nas 8 teclas, 24 tipos com barra + `botao`), **0 diferenças**, `montouMais = false` (6.714 → 6.169 montagens).
- **Controles plantados (`controles.jsonl` + `dirigido.jsonl`)**: `V` vs `V` igual (0 diffs); `E1` (não conclui antes de outra ação), `E2` (giro sem zerar `giroDaBarra`), `E3` (giro agrupado com `centroDe` velho), `E4` (histórico com passo a menos) e `E5` (agrupamento com entrada livre / encaixe no meio) todos acusados.
- **Provas antigas (`antigas.log`)**: `f149` (dirigido + 70 sequências em 7 pistas) e `f151` (70 sequências em 7 pistas) iguais à `v2.97`.
- **Chrome sem janela (`chrome-ordem.jsonl`, `chrome-imagem.jsonl`, `chrome-tempo.jsonl`)**:
  - Ordem real: `keydown → microtask → input → change` a cada repetição enquanto muda o valor; no limite (`min`/`max`), só `keydown`; no mouse, vários `input` e um único `change` no fim.
  - Imagem parada: `cima1` e `tudo-caro` (`turbo.comprimento` e `curva.giro`) pixel a pixel iguais (`V=C`, `V=V2`), controle `X` (1 pixel plantado) acusado em todas.
  - Tempo pós-`keyup` (mediana de 3 tomadas, 30 repetições a 30/s em `turbo.comprimento`, sob carga do `surge` com `load1` 29–44):
    - `cima1` 1x: `35,0 ms` (`B`) vs `42,0 ms` (`C`), 31 vs 31 montagens
    - `cima1` 4x: `155,5 ms` (`B`) vs `143,8 ms` (`C`), 31 vs 13 montagens
    - `tudo-caro` 1x: `3223,7 ms` (`B`) vs `323,6 ms` (`C`), 31 vs 6 montagens
    - `tudo-caro` 4x: `16345,3 ms` (`B`) vs `1816,1 ms` (`C`), 31 vs 3 montagens

## Como reproduzir

```bash
node bancada/f179/arvores.mjs
node bancada/f179/dirigido.mjs C
node bancada/f179/prova.mjs C todos-blocos-fechado 179 40
node bancada/f179/antigas.mjs
node bancada/f179/chrome-ordem.mjs bancada/f179/dados-medida/chrome-ordem.jsonl
node bancada/f179/chrome-imagem.mjs bancada/f179/dados-medida/chrome-imagem.jsonl cima1,tudo-caro
node bancada/f179/chrome-tempo.mjs bancada/f179/dados-medida/chrome-tempo.jsonl 3
node bancada/f179/resumo.mjs
```
