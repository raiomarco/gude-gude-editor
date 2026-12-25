# I182 — Equivalência de imagem e comportamento de `v297/grade-magra` no Chrome

Prova no Chrome headless em software (`Chromium 159.0.8154.58`, `SwiftShader`, `2d_canvas: disabled_software`, DPR 1) comparando `v297/grade-magra` (`c7f8fc07`) contra `v2.97` (`d0b95eca`).

## Resultado

- **Imagem pixel a pixel (`imagem.mjs`, relógio fixo de 1/60 s, 98 quadros por corrida):** **12/12 casos `IGUAL`** nos três modos de folga (`N` nenhuma, `S` pedaços sorteados, `T` tudo de uma vez), cobrindo 2D e 3D, Início e checkpoint, `cima4` (Maratona), `cima1` e `tudo-caro` (Tudo Caro), com queda de blocos e Recomeçar no meio. A/A da `v2.97` (`V` contra `V`) deu **0 diferenças** em todos os casos. Zero imagens de diferença geradas.
- **Sem `requestIdleCallback` (`comportamento.mjs`, lado `F`):** **3/3 `OK`** — corrida anda e grade enche sozinha em 2D (`tudo-caro`) e 3D (`cima4`) idêntica à síncrona; sair no meio não deixa timer, callback nem simulação viva.
- **Comportamento com relógio real (`comportamento.mjs`, lado `C`):** **4/4 `OK`** — sair e entrar de novo, trocar de pista (`tudo-caro` → `cima4` → `cima1`), Recomeçar 5× seguidas e trocar 2D/3D no meio do preenchimento; zero erros no console, zero trabalho em simulação antiga e todas as simulações trocadas coletadas pelo GC.
- **Controles acusados:**
  - `X` (1 pixel plantado no quadro 10): acusado em `S` e `N` (1 quadro, exatamente 1 pixel diferente, dif. 247/255).
  - `Z` (célula errada em 1 de 97 zonas): acusado em `S` e `N` (12 quadros, 370 pixels diferentes no quadro 270, dif. 35/255).
  - `K` / `KS` (`pararDePreencher?.()` removido): acusado com e sem `requestIdleCallback` (pedido pendente ao sair + `adiantarEmMorta = 1`).

## Arquivos

- [`comum.mjs`](comum.mjs): servidor local, sondas e controles lidos direto do git (`d0b95eca` e `c7f8fc07`).
- [`casos-imagem.mjs`](casos-imagem.mjs) e [`pontos.json`](pontos.json): os 12 casos de imagem, checkpoints e contagem exata de linhas (`preencherLinha`) por pista.
- [`imagem.mjs`](imagem.mjs): prova de imagem pixel a pixel (relógio na mão do roteiro, `V,V,N,S,T` e `--controle`).
- [`comportamento.mjs`](comportamento.mjs): provas de Safari (`F`), comportamento em relógio real (`C`) e controle de cancelamento (`K`, `KS`).
- [`pixels.mjs`](pixels.mjs), [`sondas.mjs`](sondas.mjs), [`resumo.mjs`](resumo.mjs): utilitários de contagem de pixels, checagem de sondas e consolidação.
- [`resumo.json`](resumo.json): resumo estruturado completo das execuções.

## Como rodar

```bash
node bancada/i182/sondas.mjs
systemd-run --user --slice=app-carga.slice --scope -q -p MemoryMax=4G -- \
  node bancada/i182/imagem.mjs /tmp/gude-i182-caso.jsonl tc-2d-inicio
systemd-run --user --slice=app-carga.slice --scope -q -p MemoryMax=4G -- \
  node bancada/i182/comportamento.mjs /tmp/gude-i182-comp.jsonl todos
```

## O que não foi provado

- Rasterização acelerada em GPU/RTX (apenas software / SwiftShader em Chrome headless).
- DPR 2 (todos os casos rodaram em DPR 1).
- Safari / WebKit real (caminho sem `requestIdleCallback` provado no Chrome com a API removida).
- Bateria de seis cortes ou medida de desempenho (tempo por quadro / abertura).
- Modo Batalha (a grade adiada atua apenas no Testar).
