# W198 — Causa dos 2 a 3 pixels do Worker no WebKit

Base: `d0b95eca` (v2.97). Candidata: `c810c65e` (`aud/integracao-33`).
Ambiente: contêiner `mcr.microsoft.com/playwright:v1.65.1-noble` (`playwright-core` `1.65.1`, WebKit `27.2` / build `2388` em software; Chromium `159.0.8154.6` como controle), DPR 1.

## Conclusão

**Não há defeito em nenhum dos 24 PRs.** A diferença vem do **rasterizador Canvas 2D do WebKit 27.2** em interação com o **relógio em lote da prova (`F.rodar`)**:

- Na bancada (`bancada/w186/comum.mjs`), `foto()` chama `F.rodar(2, 200)`, que roda dois `F.quadro(200)` seguidos antes de `F.pintar()`.
- **Sem Worker** (`v2.97` e `c810c65e` síncronas), os dois quadros executam colados na mesma microtask, sem devolver o controle ao navegador entre a pintura dos ladrilhos do penúltimo quadro e a pintura do ladrilho `-5|0|0` no último quadro (que reutiliza o canvas auxiliar `camadaDaRampa`, `520×520`).
- **Com `?worker=1`**, antes da largada (`sim.largou === false`), `motor.adiantar()` ainda não pré-carrega passos; cada `F.quadro(200)` aguarda `postMessage`/`onmessage` do Worker, cedendo um turno ao loop de eventos/flush gráfico do WebKit entre os dois quadros.
- Todas as **573.256 operações e atribuições Canvas 2D** da cena (e as **93.261 chamadas** de `pintarLadrilho("-5|0|0")`, hash IEEE-754 `10cca6c0`) são **bit a bit idênticas**. Quando a **própria `v2.97` pura (`d0b95eca`)** cede 1 quadro (`requestAnimationFrame` ou `setTimeout(2)`) entre os dois `F.quadro(200)`, ela produz **exatamente os mesmos 2 pixels** (`[63,84,119]` e `[64,94,143]`, hash `206fef74`). Ao contrário, pré-carregando os passos do Worker na largada (`W_ADIANTADO`, sem yield entre os dois quadros), `c810c65e?worker=1` dá **0 pixels** contra `v2.97` síncrona.

## 1. As três cenas, os pixels e o desenho em cada ponto

1. **`cima4-corte`, cena 1 (`largada, 3D`, `12/12` tomadas com Worker, 2 px, até 3 níveis):**
   - `(597, 422)` (mundo `(955.3, 14451.4)`, ladrilho `-5|0|0` px `(34, 456)`): `[64, 86, 122]` → `[63, 84, 119]` (`Δ = [-1, -2, -3]`). Rampa de sombra no chão (`desenharRampa` → `camadaDaRampa` com `multiply`) junto da parede de saída com ponta solta do **Funil 3D** (`bloco 75`, `parede[3633]`) na emenda com a reta `bloco 76`.
   - `(737, 451)` (mundo `(7072.9, 15718.6)`, ladrilho `-5|0|0` px `(226, 495)`): `[64, 95, 143]` → `[64, 94, 143]` (`Δ = [0, -1, 0]`). Rampa de sombra esmaecendo junto da ponta solta da `parede[2883]`, onde a reta de duas paredes (`bloco 61`) entra na reta de uma parede só (`bloco 62`, `laterais: 1`).
2. **`cima4-corte`, cena 5 (`passo 420, 3D`, `12/12` tomadas com Worker, 2 px, até 3 níveis):**
   - Os mesmos pixels `(597, 422)` e `(737, 451)` com os mesmos valores RGB, pois o ladrilho estático `-5|0|0` permanece guardado em `d.ladrilhos` desde a largada.
3. **`tudo-caro`, cena 2 (`largada, 3D de perto`, intermitente: `7/37` tomadas com Worker = `18,9%`; `30/37` dão `0` px, 3 px, até 1 nível):**
   - `(608, 640)` (`[42,53,81] → [41,52,81]`), `(608, 641)` (`[43,64,96] → [43,63,96]`) e `(608, 643)` (`[56,82,125] → [56,82,124]`). Borda inferior-esquerda e sombra de contato (`d.sombraDeContato` em `(614.35, 639.28)`) da **bolinha `id 178` (`skin 4`)** sobre o piso sombreado pela rampa da parede traseira (`parede[0]`) do `bloco 1 (comeco)`, logo após o salto de zoom `0.0281 → 0.8`.

## 2. `v2.97` contra `v2.97` (≥ 10 repetições)

- **`cima4-corte`:** 12 pares independentes (`24` tomadas) — **0 diferenças (`0/12`)**, 1 único SHA em todas as cenas.
- **`tudo-caro`:** 12 pares (`24` tomadas) + `25` tomadas adicionais (`49` tomadas) — **0 diferenças (`0/12` e `0/25`)**, 1 único SHA.
- Com fronteira de quadro real (`V_RAF` / `V_TIMEOUT`), a própria `v2.97` difere da `v2.97` em lote nos mesmos 2 pixels de `cima4-corte`.

## 3. Experiência sem o código do GUDE GUDE (`prova-webkit-puro.mjs`)

HTML autônomo (~85 linhas de Canvas 2D padrão, sem nenhum arquivo ou dado do jogo) reutilizando um canvas auxiliar `520×520` com 80 e depois 240 blocos `save/clip/darken/stroke/restore` copiados com `multiply` e `drawImage` reduzido para `1280×800`:

- **WebKit 27.2:** `sincrono` vs `sincrono2` = **0 px** (`23f25883`); `sincrono` vs `raf` = **109 px** (`b2b86e6c`); `sincrono` vs `worker` (Worker de 1 linha `onmessage=e=>postMessage(e.data)`) = **109 px** (`b2b86e6c`); **`raf` vs `worker` = 0 px**.
- **Chromium 159.0.8154.6:** **0 px** em todos os pares (`d0ffe816` nos 4 modos).

## Como repetir

```bash
docker run --rm --init --ipc=host --network none --name gude-w198-puro --cpus 2 --memory 4g \
  -e HOME=/tmp -e CANDIDATA=c810c65e -e PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
  -e PLAYWRIGHT_CORE=/caminho/playwright-core/index.mjs \
  -v "$PWD":/w/repo -w /w/repo mcr.microsoft.com/playwright:v1.65.1-noble \
  nice -n 15 node bancada/w198/prova-webkit-puro.mjs /tmp/puro.json
```
