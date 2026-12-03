# Recupera o Testar quando o canvas ou o 3D falha

## Rodada 4 — v2.7

Revalidado na v2.7. Recomeçar durante a carga iniciou uma simulação em vez de duas. A ausência de WebAssembly evitou a importação do Rapier e uma falha no quadro 3D recuperou o 2D. Os códigos, as montagens e os três PNGs do editor coincidiram.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `7e14183`.

A v2.5 ganhou os indicadores de pausa e câmera lenta. O PR verifica o Canvas e Wasm, evita recriação duplicada e recupera o 2D usando o painel existente. Conflitos em `externo.js` na abertura e no redimensionamento. As duas chamadas mantêm o posicionamento dos avisos novos.

**A/B em 03/12/2026.** Recomeçar durante a carga, 2 → 1 simulações. Sem WebAssembly, 1 → 0 importações do Rapier. Falha de desenho em 3D recupera o simples. 14 perturbações injetadas em cada lado. O lote começou com load de 4,34 / 4,18 / 3,34.

**Prova.** 14 falhas e condições induzidas por lado, incluindo perda de contexto, reinício durante a carga, falha no 3D e indisponibilidade de Worker.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

O Testar verifica o canvas, usa o 2D se o 3D falhar e cancela a abertura que foi substituída durante o carregamento. Os erros continuam passando pelo painel da v2.0.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **reinício durante a carga 2 → 1 simulações, sem WebAssembly 1 → 0 importações do Rapier.**

surge (i9-13980HX, RTX 4090 Laptop), Chromium 157.0.8103.38 em ANGLE/Vulkan nas CPUs 12–15, Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,65–4,94 / 3,88–4,16 / 3,50–3,59.

14 cenários por versão, móvel 393 × 852 e DPR 3. A falha no 3D passa para 2D.

**Prova.** `bancada/diagnostico.mjs` verificou erros, retorno ao editor, perda de contexto, nova tentativa e recuperação. A mudança fica no fluxo do Testar em `externo.js`.

**Reversão.** `git revert 5433abc`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
