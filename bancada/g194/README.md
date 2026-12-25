# G194 — Prova de imagem dos 24 PRs com canvas 2D acelerado por GPU (Metal)

Prova de equivalência de imagem entre a base `d0b95eca` (v2.97) e a candidata `d9377623` (`origin/aud/integracao-32`, junção final dos 24 PRs) com desenho **acelerado por placa gráfica** no macOS (Apple M5 Max / ANGLE Metal / Skia Graphite), executada em 25/12/2026 no `buck` em modo estritamente sem janela (`--headless=new --use-angle=metal`, `nice -n 15`, no máximo 4 Chromes simultâneos, na tomada AC).

**Veredito:** **0 diferenças reais dos 24 PRs** nas **555 cenas** (451 cenas do I160 + 104 cenas de Extras em DPR 1 e DPR 2). Todas as cenas de canvas de jogo — **Testar 3D (106/106)**, **Testar 2D (109/109)**, **Extras 3D (52/52)**, **Abertura (12/12)** e **Editor pós-Testar (23/23)** — repetiram 5/5 na base e saíram **100% idênticas pixel a pixel**. As únicas variações da base no Metal apareceram em 40 cenas de DOM do Editor em `tudo-caro` com DPR 2, e **40/40 passaram `CABE_NA_BASE`** pela regra estatística pré-registrada (`p_min >= 0,352`, 0 `DIFERENTE`, 0 `SEM_CONCLUSAO`).

## Prova de aceleração por placa (CDP `SystemInfo.getInfo`)

Confirmada em **cada** processo Chrome aberto (ver [`comum.mjs`](./comum.mjs) e [`resumo.json`](./resumo.json)):

- **Navegador:** `Chrome/159.0.8154.6` (`Google Chrome for Testing`, `--headless=new --use-angle=metal --use-gl=angle --enable-gpu-rasterization --ignore-gpu-blocklist`, sem `--enable-unsafe-swiftshader`)
- **`2d_canvas`:** `enabled`
- **`gpu_compositing`:** `enabled`
- **`rasterization`:** `enabled_force`
- **`skia_graphite`:** `enabled_on`
- **`webgl`:** `enabled`
- **`glRenderer`:** `ANGLE (Apple, ANGLE Metal Renderer: Apple M5 Max, Version 27.3 (Build 26C62))`
- **`inProcessGpu`:** `false`

## Resultado por grupo

Cobertura: 16 lotes (`testar` e `editor` em `cima1`, `tudo-caro`, `cima4`/`cima4-corte`, `canhoes-198` em DPR 1 + `cima1`, `tudo-caro` em DPR 2; `extras` em `cima1`, `tudo-caro` em DPR 1 e DPR 2). Estado lógico (`i160.estado()` e assinatura da física), `console` e `dados` foram **100% iguais** nos 16/16 lotes.

| Grupo | Cenas | Base 5× repete | Determinísticas iguais (V = C) | Variáveis (10×10) | Veredito variáveis |
|---|---:|---:|---:|---:|---|
| Testar 3D | 106 | 106 | 106 / 106 | 0 | — |
| Testar 2D | 109 | 109 | 109 / 109 | 0 | — |
| Extras 3D | 52 | 52 | 52 / 52 | 0 | — |
| Abertura | 12 | 12 | 12 / 12 | 0 | — |
| Editor (pós-Testar) | 23 | 23 | 23 / 23 | 0 | — |
| Extras Editor | 52 | 47 | 39 / 39 | 13 | 13 / 13 `CABE_NA_BASE` (`p >= 0,352`) |
| Editor | 201 | 192 | 174 / 174 | 27 | 27 / 27 `CABE_NA_BASE` (`p >= 0,470`) |
| **Total** | **555** | **541** | **515 / 515** | **40** | **40 / 40 `CABE_NA_BASE`** |

### Natureza da variação no Editor DPR 2 (`tudo-caro`)

Em todos os lotes de DPR 1 (342/342 cenas) e em `cima1` DPR 2 (102/102 cenas), tanto a base quanto a candidata foram 100% determinísticas e pixel a pixel idênticas. Somente em `tudo-caro` com DPR 2 (e **exclusivamente fora do canvas 2D/3D do jogo**, no DOM do Editor) a própria v2.97 alterna em ~10–30% das tomadas entre dois estados em duas caixas fixas:
1. Borda superior da prateleira `#ed-biblioteca`: `[23, 1147, 1567, 1224]` (165–167 px, `maiorCanal` 2–10).
2. Ícone da barra superior `#ed-barra`: `[784, 68, 799, 83]` (75 px, `maiorCanal` 83).

Na primeira bateria 10×10, 9 cenas (`editor-tudo-caro-2` índices 4, 5, 10, 17, 20, 21, 29; `extras-tudo-caro-2` índices 14, 16) caíram 10/10 no estado A em V e 8–9/10 em C (com 1–2 tomadas no estado B, além de 1 ocorrência única de glifo borrado no `<input id="nomes-pista">` na cena 5). Todas passaram `CABE_NA_BASE` pela regra congelada (`p_min = 0,47..1,0`) e foram reconfirmadas por uma bateria independente 10×10 em [`dados/verificacao-dpr2-raras.json`](./dados/verificacao-dpr2-raras.json), na qual a própria base V variou nessas mesmas caixas (índices 4, 6, 10, 11, 17, 21, 29), o glifo na cena 5 não se repetiu (0/10), nenhum HTML/CSS/elemento de DOM mudou entre `d0b95eca` e `d9377623` (apenas 12 `<link rel="modulepreload">` em `index.html`), e 100% das cenas obtiveram `CABE_NA_BASE` (`p_min >= 0,476`).

## Regra do item 2, controles e menor defeito visível

A regra para cenas variáveis foi escrita e congelada **antes** de comparar a candidata (commit `ed39ec05`, intocada em [`REGRA.md`](./REGRA.md) e [`regra.mjs`](./regra.mjs)): distância de energia sobre a matriz 20×20 (`taxa`, `pixels`, `maiorCanal`), 10.000 permutações determinísticas, Bonferroni global `alpha = 0,01` (`p <= 0,00333`) ou suportes disjuntos (`min n_VC > max n_VV`), zona cinzenta `0,00333 < p <= 0,05` → `SEM_CONCLUSAO`.

- **Controle `X` (1 pixel físico `#f0f` plantado):** acusou em **515/515** cenas determinísticas (**555/555** no total; 100%).
- **Controle `K` (`+1` nível no canal R de `t.terreno` em `texturaDoChaoDoTema`, `desenho.js`):** acusou em **158/158** cenas 3D (`106` Testar 3D + `52` Extras 3D; 100%), todas com `maiorCanal = 1` exato (`103.511` a `3.418.413` pixels afetados).
- **Menor defeito visível pela regra do item 2 (poder >= 80%, `+1` nível de cor, `dados/calibracao-regra.json`):**
  - Nas 40 cenas variáveis reais medidas no Metal e nos regimes sintéticos com ruído discreto (2 estados), contínuo 1–5 px, contínuo 5–21 px e 4 clusters 5–21 px com repetição de hash: **1 pixel extra (+1 nível)** (falso positivo <= 0,005).
  - No pior caso sintético absoluto (`clusters_5a21_sem_taxa`, 100% dos hashes distintos e variância de 5–21 px entre clusters): **6 pixels extras (+1 nível)** (96% de poder; 5 px dá 79,5% + 20,5% `SEM_CONCLUSAO`), ou **1 pixel com contraste forte (+255)** (100% de poder; falso positivo = 0).

## O que não foi provado aqui

1. **Outras GPUs e sistemas** (em especial Windows / Direct3D11 / NVIDIA RTX, onde a variação de 5 a 21 pixels no canvas foi vista antes); esta prova vale para Apple M5 Max / ANGLE Metal / Skia Graphite (macOS 27.3, Chrome 159.0.8154.6).
2. **`cima4`, `cima4-corte` e `canhoes-198` em DPR 2** (seguindo a matriz da I184, foram medidas em DPR 1; DPR 2 foi medido em `cima1` e `tudo-caro` em todos os grupos).
3. **Subsuítes da I184 fora do foco de imagem GPU** (já provadas em software na I184): `grade-folga`, `worker` (`?worker=1`), `salvar`, `subpasta`, `mutacao` e `barra`.
4. **Composição em janela visível de monitor** (restrição da bancada: apenas `--headless=new --use-angle=metal`, com aceleração confirmada via CDP).
5. **Deslocamento pequeno de probabilidade** dentro do mesmo par de estados discretos de DOM nas cenas variáveis do Editor DPR 2 (com N=10 por lado, a regra detecta >= 1 pixel novo com poder >= 80%, mas tem baixo poder para distinguir p.ex. 15% vs 25% de taxa de alternância entre os mesmos dois estados da base).

## Repetir

```bash
nice -n 15 node bancada/g194/calibrar-regra.mjs
nice -n 15 node bancada/g194/repetibilidade.mjs --conc 4
nice -n 15 node bancada/g194/comparar.mjs --controles --conc 4
nice -n 15 node bancada/g194/verificar-variacao-base.mjs
node bancada/g194/resumir.mjs
```
