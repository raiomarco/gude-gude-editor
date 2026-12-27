# X204 · Fechamento cross-browser, 3D, junção 26 PRs e auditoria de textos (`checkpoint-onda` e `limite-par`)

- **Base (v3.0 pura):** `4c7ba5b6d39065fd809c0df58795f2675fa250b7`
- **PRs avaliados (sem alterar código):**
  - `origin/pr/checkpoint-onda`: `d3aa3dfe60200629ddda97fa826b5dead70a26d8` (`fisica.js`, +18/−5)
  - `origin/pr/limite-par`: `5760c51859cbb76acef86fb9716982b37c2585e0` (`editor.js`, +3/−2)
- **Integração base (24 PRs):** `origin/aud/v300-integracao` (`70f84389d8508cc4ca39d7103f6864f7bf145e52`)
- **Ambiente:** surge (Linux), Node `v26.15.0`, contêiner Playwright `mcr.microsoft.com/playwright:v1.65.1-noble` (`--cpus 4 --memory 4g --network none`, `app-carga.slice`), **Firefox `159.0`** (WebRender por software), **WebKit `27.2`** (Cairo por software) e **Chromium `159.0.8154.6`** (Canvas 2D por software), `1280×800`, DPR 1, 27/12/2026 (Brasília, `America/Maceio`).

---

## 1. Junção local dos 24 PRs + 2 novos e 64 referências

- Merge limpo (`ort`, 0 conflitos) de `pr/checkpoint-onda` e `pr/limite-par` sobre `70f84389` (árvore resultante `b78ac7f782342a34b325a3a23f3ac9e5fc2cdac2`, diff contra `70f84389`: `editor.js +3/−2`, `fisica.js +18/−5`). Dados: [juncao-merge.txt](dados/juncao-merge.txt).
- **64/64 referências** (`bancada/referencia-4c7ba5b*.json`, base `origin/aud/v300-base`): **64 `IGUAL`**, **0 `DIFERENTE`** (`load1 = 1,42`). Dados: [juncao-64.txt](dados/juncao-64.txt).
- **Controle plantado** (`lado = Math.ceil(RAIO * 0.5)` em `lugaresNoCheckpoint`): **acusado (`rc = 1`)** em `freio-e-barreira/500/20s @final` e `cima4/500/15s @final` de `referencia-4c7ba5b-v300.json`. Dados: [juncao-controle.txt](dados/juncao-controle.txt).

## 2. `pr/checkpoint-onda` (`d3aa3dfe`) vs v3.0 pura (`4c7ba5b6`)

Pistas: **Maratona (`cima4`)**, **Tudo Caro (`tudo-caro`)**, **Circuito Espacial (`cima1`)** e **`freio-barreira-queda`**, com **30** e **500** bolinhas, semente fixa (`Math.random = () => 0.125`, `semente = 624370911`), comparando lista e ordem exatas de `lugares` (bytes IEEE-754 / `Object.is`), estado completo da física no passo 0 (após o clique) e no passo 30 (após largar), câmera efetiva e imagem RGBA nos quadros `t = 1000` (passo 0) e `t = 1500` (passo 30), sempre com A/A da v3.0 pura (`V` vs `V2`).

| Motor | Modos | Casos | Lugares (`Object.is`) | Física (p0 e p30) | Imagem RGBA (p0 / p30) | Controles acusados | Dados |
|---|---|---:|---:|---:|---|---|---|
| Firefox `159.0` | 2D e 3D | 16/16 | 16/16 | 16/16 | 16/16 e 16/16 (0 ruído A/A) | **6/6** (`C1..C3` × 2D/3D) | [checkpoint-firefox.jsonl](dados/checkpoint-firefox.jsonl) |
| WebKit `27.2` | 2D e 3D | 16/16 | 16/16 | 16/16 | 16/16 (p0); 14/16 exatos + 2/16 ruído A/A da v3.0 pura (p30)* | **6/6** (`C1..C3` × 2D/3D) | [checkpoint-webkit.jsonl](dados/checkpoint-webkit.jsonl) |
| Chromium `159.0.8154.6` | 3D | 8/8 | 8/8 | 8/8 | 8/8 e 8/8 (0 ruído A/A) | **3/3** (`C1..C3` em 3D) | [checkpoint-chromium.jsonl](dados/checkpoint-chromium.jsonl) |

\* **Diagnóstico WebKit 3D (`cima4/30` e `cima4/500`, quadro p30):** no quadro imediato após o clique (`p0`, `t = 1000`), **0 pixels diferentes** em 8/8 tomadas da v3.0 pura e na candidata. No quadro `p30` (`t = 1500`), a própria **v3.0 pura contra ela mesma (`V` vs `V2` e 6 repetições extras)** alternou entre exatamente 2 hashes com diferença idêntica (`3.364 px`, `maior = 77`, caixa `[436, 237, 771, 501]`), e a candidata produziu exatamente o hash da `V2` (0 px de diferença contra `V2`; `c30NaPura = true` nos dois casos), com lugares, câmera e física idênticos.

**Dimensionamento incidental do clique na bandeira (500 bolinhas, 1 tomada por lado, `load1` entre `1,47` e `3,81`):**
- `cima4/500`: Chromium 3D `1.461 → 1.017 ms`; Firefox 2D `2.375 → 1.721 ms`, 3D `2.302 → 1.734 ms`; WebKit 2D `1.889 → 1.402 ms`, 3D `1.794 → 1.286 ms`.
- `tudo-caro/500`: Chromium 3D `1.748 → 931 ms`; Firefox 2D `2.662 → 1.647 ms`, 3D `3.367 → 1.922 ms`; WebKit 2D `2.285 → 1.358 ms`, 3D `2.201 → 1.264 ms`.
(Valores apenas de dimensionamento; prova oficial de tempo em A/B/B/A está em `origin/aud/a203`.)

## 3. `pr/limite-par` (`5760c518`) vs v3.0 pura (`4c7ba5b6`)

Pistas de **197, 198, 199 e 200 peças** (`vagas = 3, 2, 1, 0`), **17 ordens** de seleção (Botão+Porta, Portal+saída, invertidos, mistos, avulsos e controle `XX`), **duplicar (`Ctrl+D`)** e **colar (`Ctrl+C`/`Ctrl+V`)** = **136 casos por motor**.

| Motor | Casos | Estouros v3.0 pura (máx) | Estouros `limite-par` (máx) | Cabem iguais à v3.0 | Controles acusados | Dados |
|---|---:|---:|---:|---:|---:|---|
| Firefox `159.0` | 136 | 26 (202) | **0** (200) | **110/110** (0 divergências) | **4/4** (`L1..L4`) | [limite-firefox.jsonl](dados/limite-firefox.jsonl) |
| WebKit `27.2` | 136 | 26 (202) | **0** (200) | **110/110** (0 divergências) | **4/4** (`L1..L4`) | [limite-webkit.jsonl](dados/limite-webkit.jsonl) |

Cruzamento Firefox × WebKit: **136/136** resultados idênticos.

## 4. Controles plantados (todos acusados)

- **Junção 26 PRs (1):** `lugaresNoCheckpoint_lado_0.5` em `fisica.js` → acusado pelas 64 referências (`rc = 1`).
- **`checkpoint-onda` (3 distintos × 5 combinações motor/modo = 15/15):**
  - `C1_obstaculo` (`gradeDosObstaculos` vazia, em `cima1/500`): acusado em lugares, física (p0/p30) e imagem (p0/p30).
  - `C2_redondo` (`gradeDosRedondos` vazia, em `tudo-caro/500`): acusado em lugares, física (p0/p30) e imagem (p0/p30).
  - `C3_vizinha` (`lado = Math.ceil(RAIO * 0.5)`, em `tudo-caro/500`): acusado em lugares, física (p0/p30) e imagem (p0/p30).
- **`limite-par` (4 distintos × 2 motores = 8/8):**
  - `L1_botao_sem_reserva` (`n=199`, `Ctrl+D`): `199 → 201` (acusado).
  - `L2_azul_sem_reserva` (`n=199`, `Ctrl+C/V`): `199 → 201` (acusado).
  - `L3_par_cobrado_duas_vezes` (`n=198`, `Ctrl+D`): seleção/posição diverge (`ids: 2 → 1`, `ultimoX: 13870 → 14100`, acusado).
  - `L4_off_by_one` (`n=198`, `Ctrl+C/V`): `200 → 198` (bloqueia colagem válida, acusado).

## 5. Auditoria dos textos de PR contra `bancada/a203/dados`

Roteiro: [gude-auditar-textos.mjs](gude-auditar-textos.mjs) · Dados completos: [auditoria-textos.json](dados/auditoria-textos.json).

- **Sem erro numérico nem piora omitida** nos dois textos: todas as 16 medianas de `checkpoint.md` (linhas 9–12), o exemplo `320 → 500` (linha 3), os `1.059` pontos e quantidades `[1, 30, 500, 1.000]` (linha 18), o passo a passo `197 → 199 → 201` de `limite-par.md` (linhas 4–6) e as `68` colagens (linha 12) batem com o dado bruto de `origin/aud/a203` (`7/7` blocos com ganho em todas as pistas, 0 pioras).
- **Observações de precisão / arredondamento encontradas:**
  1. `checkpoint.md` linha 1 (`1,84 s`) vs linha 9 (`1.845 ms`): ambos vêm da mediana bruta `1.844,95 ms` (`chromium.jsonl`, `cima4`), arredondada corretamente para `1,84 s` (2 casas em s) e `1.845 ms` (ms inteiro), mas lado a lado parecem divergir em 1 unidade na última casa.
  2. `checkpoint.md` linhas 5 e 9–12: omite que as medições de `a203` foram feitas com `load1` entre `8,44–9,45` (Node) e `4,74–8,56` (Chromium).
  3. `limite-par.md` linha 10 (`Três linhas em colar, no editor.js`): o diff real de `5760c518` é `+3/−2`, mas **1 das 3 linhas inseridas é comentário** (`// (reserva a vaga...)`); em código executável são **2 linhas** (1 alterada + 1 nova).
  4. `limite-par.md` linha 12 (`Testei 68 colagens perto do limite, com Botão e Porta e com Portal e saída`): das 68 colagens em `a203/dados/pares.jsonl`, **64** envolvem Botão/Porta e/ou Portal/saída e **4** são controle sem par (`XX`, dois Bumpers, vagas 1–4); nenhuma passou de 200 (`max = 200`), e `a203` cobriu pistas de 196–199 peças (agora completado com 200 peças em Firefox e WebKit).

## O que NÃO foi provado aqui

- **Celular real** (iOS Safari / Android Chrome) e entrada por toque.
- **Safari real em macOS** (aqui rodou WebKit `27.2` Linux/Cairo por software no contêiner Playwright).
- **Renderização 3D acelerada por GPU (RTX)** e **`devicePixelRatio = 2`** em Firefox/WebKit/Chromium 3D (todas as cenas desta bancada rodaram por software em `1280×800`, DPR 1).
- **Medição oficial de desempenho A/B/B/A em 3D ou em Firefox/WebKit** (aqui o tempo do clique foi coletado apenas como dimensionamento incidental; a prova é de igualdade).
- **Teste de UI de ponta a ponta do botão «Gerar código» com os 26 PRs juntos em navegador** (os 26 PRs juntos foram validados nas 64 referências de física em Node; os PRs individuais foram validados em navegador contra a v3.0 pura).

## Como repetir

```bash
bash bancada/x204/gude-juncao-64.sh
bash bancada/x204/gude-rodar-docker.sh bancada/x204/gude-checkpoint-browsers.mjs --motor firefox --modos 2d,3d
bash bancada/x204/gude-rodar-docker.sh bancada/x204/gude-checkpoint-browsers.mjs --motor webkit --modos 2d,3d
bash bancada/x204/gude-rodar-docker.sh bancada/x204/gude-checkpoint-browsers.mjs --motor chromium --modos 3d
bash bancada/x204/gude-rodar-docker.sh bancada/x204/gude-limite-browsers.mjs --motor firefox
bash bancada/x204/gude-rodar-docker.sh bancada/x204/gude-limite-browsers.mjs --motor webkit
node bancada/x204/gude-auditar-textos.mjs
node bancada/x204/gude-resumo.mjs
```
