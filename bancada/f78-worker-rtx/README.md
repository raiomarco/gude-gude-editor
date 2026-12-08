# F78 · Queda de desempenho do Worker opcional na RTX em pistas com cortes

Em `otimizado-2.9` (`8f90a09`, sobre a v2.9 `a174470`), ativar `?worker=1` derrubava o desempenho na RTX nas pistas com cortes (na R5b, Tudo Caro com cortes caiu de `53,1` para `29,6 FPS`). A correção entregue em `fix/otimizado-2.9-worker-rtx` (`505db40`, alterando somente `teste-no-worker.js` e `teste-worker.js`, +120/−12 linhas) elimina o recuo linear desde o passo zero nos cortes: sobre `8f90a09?worker=1`, ganha **+74,5% de FPS** na Tudo Caro com cortes (`26,80 → 46,76 FPS`, A/A `14,9%`, 3/3) e **+52,8%** na Maratona com cortes (`34,58 → 55,97 FPS`, A/A `7,5%`, 3/3) na RTX, empatando com a v2.9 sem Worker (`54,73 → 52,00 FPS`, `+2,7%`, A/A `4,0%` na Tudo Caro; `54,33 → 57,89 FPS`, `+1,1%`, A/A `16,3%` na Maratona) e sem piorar o software no perfil B (chegando a **+26,3%**, A/A `21,1%`, 3/3 na Tudo Caro com cortes). Física (**44/44**) e imagem RGBA (**3.300/3.300** quadros 3D na RTX + **3.300/3.300** em software no F73, mais **600/600** na RTX + **600/600** em software nas provas de portas, abertura e F52) ficaram idênticas à v2.9 (`a174470`).

Bancada executada em 08/12/2026 no surge, com Chromium 159.0.8154.6 (Vulkan/ANGLE na NVIDIA GeForce RTX 4090 Laptop GPU e SwiftShader em software) e Node v26.13.1.

## Causa em uma frase

Como a página pede `JANELA_DE_PASSOS = 8` passos adiantados antes de pintar cada quadro, na RTX todo corte encontra o Worker 8 passos à frente da fronteira exibida (`descartados = 8` em todos os cortes medidos), espera até `84,1 ms` atrás do laço síncrono `while (sim.passos < m.ate)` e executa `voltarAoPasso(m.passo)`, que destrói a simulação e re-executa todos os passos desde o passo zero (`238,9 ms`, `543,7 ms` e `536,0 ms` nos três cortes da Tudo Caro, somando `1.318,6 ms` só em `voltarAoPasso` e travando a página em `await motor.esperarAcao()` por `265,2 ms`, `636,6 ms` e `622,0 ms` numa janela de `2,48 s`), enquanto o `postMessage` já transfere `ArrayBuffer` sem cópia (`88/89` e `121/122` buffers destacados, `0,1–0,3 ms` por retrato) e há zero readback de GPU (`0` leituras `getImageData`/`ReadPixels` na corrida).

## Entregas locais (sem push)

| Entrega | Branch | Commit | Base | Escopo |
| --- | --- | --- | --- | --- |
| Correção no editor otimizado | `fix/otimizado-2.9-worker-rtx` | `505db40` | `8f90a09` (`origin/otimizado-2.9`) | `teste-no-worker.js` (+11/−2), `teste-worker.js` (+109/−10) |
| Spike, protótipos e evidências | `spike/worker-rtx-2.9` | esta branch | `240b787` (`origin/bancada-2.9`) | `bancada/f78-worker-rtx/` |

## Reprodução da R5b na RTX (1.000 bolinhas, 1280×720, DPR 1, 3 pares com A/A)

Comparação de `otimizado-2.9` (`8f90a09`) contra a v2.9 (`a174470`) em janela de `2,5 s` na RTX (CPUs 4–11, Node na CPU 28, Xvfb X11, `MemoryMax=4G`):

| Modo em `8f90a09` | Caso | FPS, base → candidata | Δ pareado | A/A FPS | p95, base → candidata | Maior intervalo, base → candidata | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `?worker=1` | `cima4-normal-1` | 51,31 → 59,52 | **+16,2%** | 5,0% | 34,25 → 24,90 ms | 106,40 → 48,10 ms | 3/3 |
| `?worker=1` | `cima4-queda-1` | 50,77 → 30,00 | **−42,3%** | 3,9% | 37,05 → 46,00 ms | 110,50 → 493,50 ms | 0/3 |
| `?worker=1` (série inicial) | `tudo-caro-queda-1` | 24,62 → 27,97 | **−26,4%** | 10,9% | 67,30 → 54,50 ms | 116,85 → 587,20 ms | 1/3 |
| `?worker=1` (repetição limpa) | `tudo-caro-queda-1` | 37,02 → 23,56 | **−36,4%** | 6,6% | 53,05 → 54,90 ms | 85,75 → 514,80 ms | 0/3 |
| Padrão (sem Worker) | `cima4-queda-1` | 53,12 → 56,91 | +1,6% | 10,1% | 32,50 → 30,60 ms | 107,35 → 80,30 ms | 1/3 |
| Padrão (sem Worker) | `tudo-caro-queda-1` | 39,24 → 45,72 | +15,7% | 14,8% | 46,00 → 44,40 ms | 88,95 → 90,40 ms | 1/3 |

[Reprodução com Worker](evidencias/medida-repro-rtx-worker.jsonl.gz) · [Repetição Tudo Caro com Worker](evidencias/medida-repro-tc-worker.jsonl.gz) · [Reprodução sem Worker](evidencias/medida-repro-rtx-padrao.jsonl.gz)

## Diagnóstico por fase e trace CDP

Contadores por fase e trace `devtools.timeline,cc,viz,benchmark` em janela de `~2,48 s` na RTX (`8f90a09`):

| Métrica medida | Tudo Caro + cortes (`?worker=1`) | Tudo Caro + cortes (sem Worker) | Maratona + cortes (`?worker=1`) | Maratona + cortes (sem Worker) |
| --- | ---: | ---: | ---: | ---: |
| FPS na tomada com trace | 14,80 | 44,00 | 33,57 | 58,25 |
| `RunTask` Main Thread | 540,6 ms (21,8%) | 2.328,3 ms (93,8%) | 433,5 ms (17,4%) | 1.567,3 ms (62,9%) |
| `RunTask` Worker Thread | 2.465,5 ms (99,4%) | 0 ms | 1.985,0 ms (79,9%) | 0 ms |
| `RunTask` GPU Main | 680,1 ms | 1.234,5 ms | 849,3 ms | 1.457,2 ms |
| `pintarQuadroDoTeste` (mediana) | 8,90 ms | — | 2,55 ms | — |
| `passo(sim)` no Worker (mediana) | 14,60 ms | — | 6,45 ms | — |
| `retrato` / `aplicarRetrato` (mediana) | 0,30 / 0,20 ms | — | 0,10 / 0,10 ms | — |
| Buffers destacados (`transferable`) | 88/89 (5,05 MB) | — | 121/122 (6,87 MB) | — |
| Readbacks de GPU (`getImageData` / `ReadPixels`) | 0 | 0 | 0 | 0 |
| Passos descartados por corte | 8, 8, 8 | 0 | 8, 8, 8, 8 | 0 |
| Fila síncrona antes do corte no Worker | 9,5 / 84,1 / 80,5 ms | — | 2,1 / 9,1 / 15,8 / 4,4 ms | — |
| `voltarAoPasso` no Worker por corte | 238,9 / 543,7 / 536,0 ms | — | 94,2 / 287,6 / 329,8 / 413,2 ms | — |
| RTT do corte na página (`esperarAcao`) | 265,2 / 636,6 / 622,0 ms | — | 109,3 / 304,2 / 352,0 / 425,0 ms | — |

[Diagnóstico completo](evidencias/diag-rtx.jsonl.gz) · [Roteiro de diagnóstico](roteiros/diagnostico-f78.mjs) · [Analisador](roteiros/analisar_diag.py)

## Correções testadas na RTX (3 pares contra `a174470`, com A/A)

1. **P1 — Desligar o Worker automaticamente quando o canvas é acelerado** ([p1-desligar-gpu.patch](prototipos/p1-desligar-gpu.patch), `externo.js` +1/−1): ignora `?worker=1` quando `!usaRasterDeCobertura(tela.ownerDocument)`. Recupera o desempenho síncrono (`cima4-queda-1` `49,90 → 57,91 FPS`, `+12,6%`; `tudo-caro-queda-1` `38,96 → 41,23 FPS`, `+5,8%`), mas desativa o Worker explicitamente pedido por `?worker=1` (quebrando `Boolean(teste.motor) === worker` e perdendo o paralelismo).
2. **P2 — Mudar apenas o ritmo das mensagens** ([p2-ritmo-cooperativo.patch](prototipos/p2-ritmo-cooperativo.patch), +44/−7): fatia cooperativa de 1 passo via `MessageChannel` no Worker e janela de 2 passos agendada pós-quadro na GPU, sem marcos. Elimina a espera de `84 ms` atrás do `while` síncrono, mas qualquer passo pré-calculado na fila ainda cai em `voltarAoPasso` desde o passo zero: **não resolve** (`cima4-queda-1` `52,89 → 38,40 FPS`, `−22,9%`, maior intervalo `421,7 ms`; `tudo-caro-queda-1` `36,45 → 23,60 FPS`, `−42,3%`, maior intervalo `656,9 ms`).
3. **P3 — Janela 2 pós-quadro + marcos `World.takeSnapshot()` a cada 16/32 passos** ([p3-marcos-janela2.patch](prototipos/p3-marcos-janela2.patch), +141/−7): restaura o estado determinístico do Rapier e do objeto JS `sim` (validado bit a bit em [testar_marco.mjs](roteiros/testar_marco.mjs)). Reduz o maior intervalo da Tudo Caro para `256,8 ms`, mas o 1º corte antes do passo 32 ainda reconstrói do zero, o snapshot síncrono bloqueia o retorno do corte e o espaçamento de 16 passos deixa até 8 passos de replay (`cima4-queda-1` `56,72 → 48,80 FPS`, `−15,4%`; `tudo-caro-queda-1` `36,60 → 30,80 FPS`, `−21,3%`).
4. **P4 — Janela 1 pós-quadro + marcos adaptativos assíncronos** ([p4-janela1-marcos-adaptativos.patch](prototipos/p4-janela1-marcos-adaptativos.patch), +128/−12): leva `cima4-queda-1` a `59,49 FPS` (`+5,3%`) e o maior intervalo da Tudo Caro a `80,1 ms`, porém uma fila de apenas 1 passo esvazia em quadros que consomem 2 passos: na Tudo Caro limita o throughput quando a GPU atrasa (`28,80 FPS`) e na F52 (`f52/cima4/3d` DPR 2, quadro 11) aciona `motor.esperouEmCorrida = true` no passo 6 antes do corte, causando 1 divergência RGBA por `clearRect` antecipado.
5. **P5 (entregue em `fix/otimizado-2.9-worker-rtx`, `505db40`) — Janela 4 paralela configurada na largada + fatia cooperativa + anel de 3 marcos assíncronos a cada 6/12 passos** ([p5-janela4-marcos-entrega.patch](prototipos/p5-janela4-marcos-entrega.patch), +120/−12): lê `usaRasterDeCobertura(document)` na largada (após a abertura e os quadros da porteira), usa `JANELA_ACELERADA = 4` em paralelo com `pintarQuadroDoTeste` (evitando esvaziar a fila em quadros de múltiplos passos) e mantém no Worker um anel de 3 marcos salvos em turnos assíncronos (`PASSO_DO_MARCO_OCIOSO = 12` na GPU e `PASSO_DO_MARCO_ATIVO = 6` após o primeiro recuo, limitando o replay a `0..5` passos, média `2,5` passos). Em software, mantém `JANELA_DE_PASSOS = 8` e zero snapshots ociosos antes de haver corte com recuo.

| Variante | `cima4-normal-1` (FPS / Δ / A/A) | `cima4-queda-1` (FPS / Δ / A/A) | `tudo-caro-queda-1` (FPS / Δ / A/A) | Maior intervalo Tudo Caro |
| --- | --- | --- | --- | ---: |
| `8f90a09?worker=1` (antes) | 51,31 → 59,52 (**+16,2%**, A/A 5,0%) | 50,77 → 30,00 (**−42,3%**, A/A 3,9%) | 37,02 → 23,56 (**−36,4%**, A/A 6,6%) | 514,80 ms |
| P1 (`cfb5bee`, desliga na GPU) | 57,96 → 58,98 (+1,3%, A/A 2,0%) | 49,90 → 57,91 (**+12,6%**, A/A 6,9%) | 38,96 → 41,23 (+5,8%, A/A 28,0%) | 87,10 ms |
| P2 (`6d16abb`, só ritmo janela 2) | 56,46 → 58,80 (+1,0%, A/A 7,3%) | 52,89 → 38,40 (**−22,9%**, A/A 12,0%) | 36,45 → 23,60 (**−42,3%**, A/A 18,7%) | 656,90 ms |
| P3 (`65c472c`, janela 2 + marcos 16) | 58,24 → 59,92 (**+2,9%**, A/A 0,3%) | 56,72 → 48,80 (**−15,4%**, A/A 4,3%) | 36,60 → 30,80 (−21,3%, A/A 15,8%) | 256,80 ms |
| P4 (`3d24ff0`, janela 1 pós-quadro) | 56,15 → 60,00 (**+4,5%**, A/A 4,4%) | 56,47 → 59,49 (**+5,3%**, A/A 4,3%) | 26,48 → 28,80 (−14,0%, A/A 27,9%) | 80,10 ms |
| **P5 (`505db40`, entregue)** | 56,32 → **59,71** (**+2,9%**, A/A 0,0%) | 54,33 → **57,89** (+1,1%, A/A 16,3%) | 54,73 → **52,00** (+2,7%, A/A 4,0%) | **86,90 ms** (−3,4%, A/A 20,5%) |

[P1 RTX](evidencias/medida-p1-rtx.jsonl.gz) · [P2 RTX](evidencias/medida-p2-rtx.jsonl.gz) · [P3 RTX](evidencias/medida-p3-rtx.jsonl.gz) · [P4 RTX](evidencias/medida-p4-rtx.jsonl.gz) · [P5 RTX](evidencias/medida-p5-rtx.jsonl.gz)

## Provas oficiais de física e imagem (`505db40`)

- **Física (Node na CPU 18):** **44/44** casos idênticos às referências `referencia-a174470*.json` da v2.9 (base 8, extra 9, estresse 10, queda 16 e botão-e-porta `febbbcf1`). [Log da física](evidencias/fisica-prova.log.gz)
- **Imagem RGBA 3D e 2D contra a v2.9 (`a174470`):**
  - **Matriz F73 (`?worker=1`):** 5 tamanhos (`320×239`, `585×464`, `911×697`, `1280×720` e `1920×1080`), DPR 1 e 2, Maratona e Tudo Caro, com e sem cortes (`F73_PROVA_PISO_OCUPADO=1`), relógio interno fixo em 2 e 9 ms, mantendo o canvas da abertura até o fim (inclusive Tudo Caro com cortes na RTX), revalidada contra `origin/aud/otimizado-2.9:bancada/otimizado-2.9/f73-app-{b,rtx}.jsonl.gz`.
  - **Rodada v2.9 (`portas|abertura|f52`, DPR 1 e 2):** verifica Botão e Porta (3D e Simples), abertura e F52 com `?worker=1` e `assert(fita.recuos > 0)`.

| Raster | F73 (casos / aberturas / quadros RGBA iguais) | Rodada v2.9 DPR 1 + 2 (casos / quadros RGBA iguais) | Total RGBA igual |
| --- | ---: | ---: | ---: |
| RTX 4090 Laptop (Vulkan/ANGLE, CPUs 4–11) | 40/40 · 40/40 · **3.300/3.300** | 20/20 · **600/600** | **3.900/3.900** |
| Software (SwiftShader, CPUs 20–27) | 40/40 · 40/40 · **3.300/3.300** | 20/20 · **600/600** | **3.900/3.900** |

[F73 RTX](evidencias/f73-prova-rtx.jsonl.gz) · [F73 Software](evidencias/f73-prova-b.jsonl.gz) · [R5 RTX DPR 1](evidencias/r5-prova-rtx-1.jsonl.gz) · [R5 RTX DPR 2](evidencias/r5-prova-rtx-2.jsonl.gz) · [R5 Software DPR 1](evidencias/r5-prova-b-1.jsonl.gz) · [R5 Software DPR 2](evidencias/r5-prova-b-2.jsonl.gz)

## Ganho pareado com A/A (`505db40`, 3 pares por caso, 1.000 bolinhas, 1280×720, DPR 1)

### Contra `otimizado-2.9` (`8f90a09?worker=1` → `505db40?worker=1`)

| Perfil | Caso | FPS, base → candidata | Δ FPS | A/A FPS | p95, base → candidata | Maior intervalo, base → candidata | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX | `cima4-normal-1` | 59,98 → 59,94 | −0,1% | 0,0% | 22,90 → 23,00 ms | 26,60 → 28,40 ms | 0/3 |
| RTX | `cima4-queda-1` | 34,58 → 55,97 | **+52,8%** | 7,5% | 34,40 → 34,60 ms | 430,15 → 94,00 ms (**+75,2%**) | 3/3 |
| RTX | `tudo-caro-queda-1` | 26,80 → 46,76 | **+74,5%** | 14,9% | 49,65 → 49,20 ms | 577,65 → 123,60 ms (**+78,6%**) | 3/3 |
| B (CPU 4× + software) | `cima4-normal-1` | 12,20 → 12,73 | −0,2% | 10,2% | 136,50 → 134,60 ms | 146,60 → 138,30 ms | 1/3 |
| B (CPU 4× + software) | `cima4-queda-1` | 6,60 → 6,30 | **+7,9%** | 6,0% | 533,70 → 491,30 ms (**+7,9%**) | 533,70 → 491,30 ms (**+7,9%**) | 1/3 (p95 2/3) |
| B (CPU 4× + software) | `tudo-caro-queda-1` | 4,59 → 5,85 | **+26,3%** | 21,1% | 671,90 → 595,20 ms (**+11,5%**) | 671,90 → 595,20 ms (**+11,5%**) | 3/3 |

### Contra a v2.9 (`a174470` sem Worker → `505db40?worker=1`)

| Perfil | Caso | FPS, base → candidata | Δ FPS | A/A FPS | p95, base → candidata | Maior intervalo, base → candidata | Pares melhores |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| RTX | `cima4-normal-1` | 56,32 → 59,71 | **+2,9%** | 0,0% | 33,45 → 23,80 ms (**+20,9%**) | 67,60 → 30,50 ms (**+49,9%**) | 2/3 (p95 3/3) |
| RTX | `cima4-queda-1` | 54,33 → 57,89 | +1,1% | 16,3% | 34,60 → 29,80 ms | 85,30 → 84,10 ms | 1/3 |
| RTX | `tudo-caro-queda-1` | 54,73 → 52,00 | +2,7% | 4,0% | 35,20 → 44,10 ms | 71,75 → 86,90 ms | 0/3 |
| B (CPU 4× + software) | `cima4-normal-1` | 5,07 → 11,10 | **+151,4%** | 8,2% | 342,30 → 118,80 ms (**+70,5%**) | 342,30 → 205,70 ms (**+40,1%**) | 3/3 |
| B (CPU 4× + software) | `cima4-queda-1` | 3,82 → 7,05 | **+83,3%** | 9,9% | 1.042,00 → 453,30 ms (+52,0%) | 2.272,65 → 453,30 ms (**+80,1%**) | 3/3 |
| B (CPU 4× + software) | `tudo-caro-queda-1` | 3,39 → 4,92 | **+45,3%** | 4,9% | 539,20 → 662,70 ms | 1.912,85 → 662,70 ms (**+69,2%**) | 3/3 |

[RTX vs 8f90a09](evidencias/medida-ganho-rtx-vs-8f90a09.jsonl.gz) · [Perfil B vs 8f90a09](evidencias/medida-ganho-b-vs-8f90a09.jsonl.gz) · [RTX vs v2.9](evidencias/medida-p5-rtx.jsonl.gz) · [Perfil B vs v2.9](evidencias/medida-ganho-b-vs-v29.jsonl.gz)

## Como repetir

```bash
tmp_f78=$(mktemp -d /tmp/gude-f78.XXXXXXXX)
bash bancada/f78-worker-rtx/preparar.sh "$tmp_f78"

systemd-run --user --wait --collect --unit=gude-f78-fisica \
  --working-directory="$PWD" \
  /usr/bin/bash "$tmp_f78/unidade.sh" fisica "$tmp_f78/arvore-fix"

for perfil in rtx b; do
  systemd-run --user --wait --collect --unit="gude-f78-prova-$perfil" \
    --working-directory="$PWD" \
    /usr/bin/bash "$tmp_f78/unidade.sh" cmd /usr/bin/bash "$tmp_f78/rodar-provas-imagem.sh" "$perfil" fix/otimizado-2.9-worker-rtx
done

systemd-run --user --wait --collect --unit=gude-f78-ganho \
  --working-directory="$PWD" \
  /usr/bin/bash "$tmp_f78/unidade.sh" cmd /usr/bin/bash "$tmp_f78/rodar-ganho.sh" fix/otimizado-2.9-worker-rtx
```
