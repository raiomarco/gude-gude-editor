# T188 — Paridade da integração em celular e tablet (toque real, tela pequena, DPR alto)

Prova comparando a base v2.97 (`d0b95eca`) contra a candidata (`d9377623`, integração dos 24 PRs em `origin/aud/integracao-32`) em Chrome headless (`159.0.8154.58`, canvas 2D por software `disabled_software`) com toque real pelo CDP (`Input.dispatchTouchEvent`, `hasTouch: true`, `isMobile: true`).

## Resultado

- **Paridade funcional e visual:** **60 / 60 rodadas passaram** (6 telas × 2 pistas × 5 grupos de cenas), somando **762 / 762 cenas** com imagem bit-a-bit igual e estado igual entre `d0b95eca` e `d9377623`. Nenhuma imagem de diferença foi gerada.
- **v2.97 contra ela mesma (`V vs V2`):** **762 / 762** cenas sem ruído (0 diferenças de imagem e 0 de estado).
- **Controles acusados:** **762 / 762** no pixel físico plantado (`X`), **60 / 60** no gesto com 1 px de diferença (`G`) e **60 / 60** no erro plantado no editor/física/código (`M`).
- **Defeitos novos dos 24 PRs:** **nenhum**.

| Tela | Grupo | Rodadas | Iguais (img / est) | Controle acusado |
| --- | --- | ---: | --- | --- |
| 390x844@3 pe | g1 | 2 | 37/37 img, 37/37 est | px+1px+mut |
| 390x844@3 pe | g2 | 2 | 20/20 img, 20/20 est | px+1px+mut |
| 390x844@3 pe | g3 | 2 | 16/16 img, 16/16 est | px+1px+mut |
| 390x844@3 pe | g4 | 2 | 40/40 img, 40/40 est | px+1px+mut |
| 390x844@3 pe | g5 | 2 | 14/14 img, 14/14 est | px+1px+mut |
| 844x390@3 deitada | g1 | 2 | 37/37 img, 37/37 est | px+1px+mut |
| 844x390@3 deitada | g2 | 2 | 20/20 img, 20/20 est | px+1px+mut |
| 844x390@3 deitada | g3 | 2 | 16/16 img, 16/16 est | px+1px+mut |
| 844x390@3 deitada | g4 | 2 | 40/40 img, 40/40 est | px+1px+mut |
| 844x390@3 deitada | g5 | 2 | 14/14 img, 14/14 est | px+1px+mut |
| 360x740@2 pe | g1 | 2 | 37/37 img, 37/37 est | px+1px+mut |
| 360x740@2 pe | g2 | 2 | 20/20 img, 20/20 est | px+1px+mut |
| 360x740@2 pe | g3 | 2 | 16/16 img, 16/16 est | px+1px+mut |
| 360x740@2 pe | g4 | 2 | 40/40 img, 40/40 est | px+1px+mut |
| 360x740@2 pe | g5 | 2 | 14/14 img, 14/14 est | px+1px+mut |
| 740x360@2 deitada | g1 | 2 | 37/37 img, 37/37 est | px+1px+mut |
| 740x360@2 deitada | g2 | 2 | 20/20 img, 20/20 est | px+1px+mut |
| 740x360@2 deitada | g3 | 2 | 16/16 img, 16/16 est | px+1px+mut |
| 740x360@2 deitada | g4 | 2 | 40/40 img, 40/40 est | px+1px+mut |
| 740x360@2 deitada | g5 | 2 | 14/14 img, 14/14 est | px+1px+mut |
| 820x1180@2 pe | g1 | 2 | 37/37 img, 37/37 est | px+1px+mut |
| 820x1180@2 pe | g2 | 2 | 20/20 img, 20/20 est | px+1px+mut |
| 820x1180@2 pe | g3 | 2 | 16/16 img, 16/16 est | px+1px+mut |
| 820x1180@2 pe | g4 | 2 | 40/40 img, 40/40 est | px+1px+mut |
| 820x1180@2 pe | g5 | 2 | 14/14 img, 14/14 est | px+1px+mut |
| 1180x820@2 deitada | g1 | 2 | 37/37 img, 37/37 est | px+1px+mut |
| 1180x820@2 deitada | g2 | 2 | 20/20 img, 20/20 est | px+1px+mut |
| 1180x820@2 deitada | g3 | 2 | 16/16 img, 16/16 est | px+1px+mut |
| 1180x820@2 deitada | g4 | 2 | 40/40 img, 40/40 est | px+1px+mut |
| 1180x820@2 deitada | g5 | 2 | 14/14 img, 14/14 est | px+1px+mut |

## Desempenho no arrasto com o dedo (Tudo Caro, 200 peças, grupo ligado de 73 peças, CPU 4×)

Rodadas alternadas (`V, C`, `C, V`, ...) com relógio real em `perf-arrasto.mjs` (sem instrumentação no código do editor):

| Tela | Rodadas × passos | Base `d0b95eca` (quadro p50 / média / p95) | Candidata `d9377623` (quadro p50 / média / p95) | Razão `C/V` (p50 / média) |
| --- | --- | --- | --- | --- |
| `390x844@3 pe` | 4 × 25 (100 quadros/lado) | 1016,6 / 994,3 / 1616,6 ms | 583,3 / 642,6 / 1233,3 ms | **0,574× / 0,646×** |
| `820x1180@2 pe` | 3 × 30 (90 quadros/lado) | 699,9 / 774,6 / 1350,1 ms | 550,0 / 592,4 / 966,7 ms | **0,786× / 0,765×** |

- Nenhum dos 24 PRs piora no toque: a candidata foi mais rápida em 7/7 rodadas alternadas (4/4 no celular, 3/3 no tablet).
- Na medição complementar por fase (20 passos, CPU 4×), `reanalisarRapido` caiu de `118,3 ms` para `20,5 ms` no celular (`75,7 → 17,5 ms` no tablet) e `imaPara` caiu de `7,1 ms` para `2,4 ms` (`6,8 → 2,1 ms` no tablet). O restante do tempo de quadro é rasterização do canvas 2D por software sob CPU 4×.

## Coisas que a v2.97 já faz errado no toque (iguais nos dois lados; sem propor PR)

1. **`pointercancel` no meio do arrasto de peça (`editor.js:2203`):** descarta `arraste` sem devolver a peça para `origens`, sem chamar `reanalisar()` e sem gravar histórico — observado em **12/12** rodadas de `g2` (ao contrário do `pointercancel` da biblioteca ou da entrada do 2º dedo, que revertem e reanalisam).
2. **Teclado virtual em celular deitado corta o botão `#nomes-ok` (`index.html:816-818`):** `.centro-ext` não tem rolagem vertical nem `.janela-ext` limita altura; nas **4/4** rodadas de `g3` em celular deitado (`844x210` e `740x195`), `#nomes-ok` sai para baixo da tela até o teclado fechar.
3. **Aba escondida (`visibilitychange`) no meio de um arrasto (`editor.js`):** não há listener de `visibilitychange` e o `blur` só limpa `teclasDaCamera`; se o navegador ocultar a aba sem sintetizar `pointercancel`, `dedos` e `arraste` continuam abertos na volta — observado em **12/12** rodadas de `g5`.
4. **Sobreposição de `#ed-opcoes-lado` (`z-index: 6`, `editor.js:2806`) sobre `#ed-ferramentas` (`z-index: 2`, `index.html:666-667`):** em celular deitado baixo (`740x360`), quando a peça escolhida fica na faixa inferior, os botões flutuantes ao lado da peça podem cobrir `#ed-grupo-toque` / `#ed-desfazer-toque` (reproduzido ao montar o `g1`; no roteiro final o grupo é testado após desmarcar a peça).

## Grupos de cenas

- `g1`: escolher peça, barras do painel (`#ed-opcoes-lado`), arrasto 1 dedo, seleção e arrasto de grupo (`#ed-grupo-toque`), puxar da biblioteca (`reta` e `ligacao`), arrasto da alça `ponta` com dedo, pan com 1 dedo, pinça zoom in/out, toque duplo e toque longo (`contextmenu` bloqueado).
- `g2`: 2º dedo entra no meio do arrasto (reverte peça à origem e inicia pinça), 2º dedo sai e entra de novo, `pointercancel` no meio do arrasto de peça e da biblioteca, girar tela no meio do arrasto.
- `g3`: teclado virtual (foco no campo de código `.ext-campo` e nos campos `#nomes-pista`/`#nomes-autor`, com encolhimento de altura da viewport).
- `g4`: abrir por código, temas por toque, desfazer e refazer pelos botões de toque, arrastar checkpoint com dedo, Testar 2D/3D + pinça no Testar, Recomeçar, voltar ao editor e sair (confirmação dupla).
- `g5`: `visibilitychange` (aba escondida por 5 s + `Page.setWebLifecycleState` `frozen`/`active`) no Testar 2D/3D e no meio de um arrasto no editor.

## Como repetir

```bash
node bancada/t188/rodar-tudo.mjs /tmp/gude-t188-dados --png bancada/t188/diferencas --max 4
node bancada/t188/perf-arrasto.mjs /tmp/gude-t188-perf-cel390.json --rodadas 4 --passos 25 --telas cel390-pe --cpu 4
node bancada/t188/perf-arrasto.mjs /tmp/gude-t188-perf-tab820.json --rodadas 3 --passos 30 --telas tab820-pe --cpu 4
node bancada/t188/resumo.mjs /tmp/gude-t188-dados /tmp/gude-t188-perf-cel390.json,/tmp/gude-t188-perf-tab820.json bancada/t188/resumo.json
```
