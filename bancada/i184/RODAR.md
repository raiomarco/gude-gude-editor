# I184: a junção final dos 24 PRs no navegador, em imagem, funcionamento, grade adiada e Worker

Base: `d0b95eca` (v2.97). Candidata: `origin/aud/integracao-32` `d9377623` (lista final de 24 PRs). Medido em 25/12/2026, no surge (Linux), com Chromium `159.0.8154.58`, canvas 2D por software (`disabled_software` / `SwiftShader`).

## Resumo dos grupos

| Grupo | Pistas / Cenários | Resultado |
|---|---|---|
| Abertura e editor (I160), DPR 1 | `cima1`, `cima4`, `tudo-caro`, `canhoes-198` | 141/141 (36, 33, 36, 36) |
| Abertura e editor (I160), DPR 2 | `cima1`, `tudo-caro` | 72/72 (36, 36) |
| Testar (I160), DPR 1 | `cima1`, `cima4-corte`, `tudo-caro`, `canhoes-198` | 157/157 (40, 41, 41, 35) |
| Testar (I160), DPR 2 | `cima1`, `tudo-caro` | 81/81 (40, 41) |
| Extras editor e desenho, DPR 1 | `cima1`, `tudo-caro` (temas 2×, 3D 2×/2+1 temas, pós-Testar, 2 zooms × 1.000 bolinhas) | 52/52 (26, 26) |
| Grade incompleta (`grade-folga`, modos `N`, `S`, `T`), imagem | 12 casos (`cima1`, `cima4`, `tudo-caro`, 2D/3D, início/checkpoint, queda/recomeçar; 98 quadros/tomada) | 12/12 `IGUAL` (0 fora, 0 base instável) |
| Grade incompleta (`grade-folga`), comportamento | 3 Safari sem `requestIdleCallback` (`F`) + 4 relógio real (`C`) | 7/7 `OK` |
| Worker de verdade (`?worker=1`), corridas | `cima1`, `cima4-corte`, `tudo-caro` (imagem + estado + assinatura do Worker) | 73/73 (27, 23, 23) |
| Worker de verdade (`?worker=1`), falhas e grade nova | Falha na abertura (2 pistas), falha no meio no passo 60 (2 pistas), Worker + grade juntos (3 pistas) | 5/5 `OK` |
| Salvar e reabrir | `cima1`, `cima4-corte`, `tudo-caro`, `canhoes-198` | 4/4 iguais |
| Subpasta `/gude-gude-editor/` | Sem Worker e com `?worker=1` | 2/2 `OK` |
| Mutação e barra | `mutacao.mjs` (só `ateAsParedes2` em `canhoes` no 3D), `barra.mjs` (8/8 iguais crua e redesenhada) | `OK` |

## Controles

- **Ruído da base (V vs V2):** 451/451 no I160, 52/52 nos extras, 73/73 no Worker, 0 quadros instáveis nos 12 casos e 2 controles de `grade-folga`.
- **1 pixel trocado (`X`):** acusou em 451/451 (I160), 52/52 (extras), 73/73 (Worker) e nos 2 controles de `grade-folga` (quadro 10 em `S` e `N`).
- **Mutantes de lógica:**
  - Editor (`E`): acusou em `cima1` (2/36) e `tudo-caro` (2/36).
  - Testar (`T`): acusou em `cima1` (29/40 img, 32/40 est) e `tudo-caro` (10/41 img, 11/41 est).
  - Extras: acusou em `cima1` (2/26) e `tudo-caro` (6/26).
  - Worker (mutação dentro de `teste-worker.js`): acusou em `cima1` (19/27) e `tudo-caro` (7/23).
  - Grade incompleta (`Z`, célula corrompida): acusou 12/98 quadros (q=270..600) em `S` (`tc-2d-inicio`) e `N` (`cima4-2d-inicio`).
  - Cancelamento da folga (`K` e `KS`): 2/2 `CONTROLE_ACUSADO`.

## Repetir

```bash
RUN="systemd-run --user --slice=app-carga.slice --scope -q nice -n 15"
$RUN node bancada/i184/roteiro.mjs editor bancada/i184/dados-medida/editor-cima1-1.jsonl --pista cima1 --dpr 1 --mutante
$RUN node bancada/i184/roteiro.mjs testar bancada/i184/dados-medida/testar-cima1-1.jsonl --pista cima1 --dpr 1 --mutante
$RUN node bancada/i184/roteiro.mjs salvar bancada/i184/dados-medida/salvar-cima1-1.jsonl --pista cima1
$RUN node bancada/i184/subpasta.mjs bancada/i184/dados-medida/subpasta.jsonl <codigo-cima1>
$RUN node bancada/i184/extras.mjs bancada/i184/dados-medida/extras-cima1-1.jsonl --pista cima1 --dpr 1 --mutante
$RUN node bancada/i184/worker.mjs corrida bancada/i184/dados-medida/worker-cima1-1.jsonl --pista cima1 --dpr 1 --mutante
$RUN node bancada/i184/worker.mjs falhas bancada/i184/dados-medida/worker-falhas.jsonl
$RUN node bancada/i184/grade-folga/comportamento.mjs bancada/i184/dados-medida/grade-comportamento.jsonl todos
$RUN node bancada/i184/grade-folga/imagem.mjs bancada/i184/dados-medida/grade-tc-2d-inicio.jsonl tc-2d-inicio
```
