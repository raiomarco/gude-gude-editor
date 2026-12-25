# B187 — Prova do modo batalha (24 PRs juntos vs v2.97)

Verifica se os 24 PRs integrados em `origin/aud/integracao-32` mudam algo nos ganchos públicos do modo batalha (*battle royale*) em relação à v2.97, em Node.

- **BASE (V):** `d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b` (`d0b95eca`, v2.97)
- **CANDIDATA (N):** `d937762395f1d3cef3c007749acebd00f2485ed6` (`d9377623`, `origin/aud/integracao-32`, 24 PRs)
- **Controle sem `pr/batalha-vetor` (`N-sem-bv`):** `N` com o revert de uma linha do `pr/batalha-vetor` (`e55561d4`) para separar a correção proposital do vetor compartilhado em `sim.batalha.empurrar(b, v)`.

## Roteiros

| Arquivo | O que faz |
|---|---|
| `preparar.mjs` | Extrai `V`, `N`, `N-sem-bv`, controles de célula e árvores do Worker para `%TEMP%/gude-b187` |
| `comum-arena.mjs` | Arena determinística usando só ganchos públicos (`sim.batalha.empurrar`/`depois`, `eliminar`, `derrubarBlocos`, `sim.mundo`/`sim.RAPIER`, `emCimaDoPiso`, `turboEmbaixo`, `direcoesDaPista`) |
| `arena.mjs` | Arena principal (8 pistas × 30/200/1.000 bolinhas × 1.200 passos), separação de `pr/batalha-vetor`, controles plantados e reuso de `pista` (`pr/preparar-pista`) |
| `arena-percurso.mjs` | Arena ao longo do percurso (quedas sob bolinhas, roletas, canhões, turbos, caixas, `tamanhoDaBolinha=2`, controles 100% acionados) |
| `arena-roletas-canhoes.mjs` | Stress de roletas rápidas (`pr/pas-casas`, até 187 roletas), canhões (531 mil voos e 68 choques no ar) e quedas tardias |
| `grade-adiada.mjs` | Compara grades grossas, consultas públicas, `sim.celulas` incompleta (passo 0, 60 passos sob demanda e pós-queda) e controle de 1 célula errada |
| `worker-caso.mjs` / `worker-comparar.mjs` | Roda `externo.js` real com `node:worker_threads` em 6 cenários de batalha (`w1`..`w6`, incluindo `continuarBatalhaNaPagina` no meio da corrida, durante `await motor.avancar()`, com checkpoint, Recomeçar/Voltar e controle de transição) |
| `resumo.mjs` | Consolida todos os `.jsonl` em `dados/resumo.txt` |

## Como reproduzir

```powershell
node bancada/b187/preparar.mjs
node bancada/b187/grade-adiada.mjs bancada/b187/dados/grade-adiada.jsonl
node bancada/b187/worker-comparar.mjs bancada/b187/dados/worker-batalha.jsonl
node bancada/b187/arena.mjs --modo principal --pistas cima3,cima4,tudo-caro,roletas --quantas 30,200 --passos 1200 --saida bancada/b187/dados/arena-30-200-g1.jsonl
node bancada/b187/arena.mjs --modo controles --pistas cima3,cima4,tudo-caro,roletas,canhoes-16,bumper-e-caixa,portal-e-encontro,apocalipse --quantas 30,200 --passos 1200 --saida bancada/b187/dados/arena-controles.jsonl
node bancada/b187/arena-percurso.mjs --modo controles --pistas cima3,cima4,tudo-caro,roletas,canhoes-16,bumper-e-caixa,portal-e-encontro,apocalipse --quantas 30,200 --passos 1200 --saida bancada/b187/dados/percurso-controles.jsonl
node bancada/b187/arena-roletas-canhoes.mjs bancada/b187/dados/arena-roletas-canhoes.jsonl
node bancada/b187/resumo.mjs
```

## Resumo dos resultados

Veja `dados/resumo.txt` e os 25 arquivos `.jsonl` em `dados/`.

- **Zero defeitos encontrados** nos 24 PRs juntos em todas as provas de paridade (assinatura bit a bit a cada passo).
- **Diferenças conhecidas e documentadas:**
  1. `pr/batalha-vetor`: `sim.batalha.empurrar(b, v)` passa a entregar vetor próprio `b.corpo.linvel()` (em 35 casos com vetor guardado, `V=N-sem-bv` 35/35 iguais e `V!=N` 35/35 proposital, zerando 1,75M+ mutações espúrias de vetor).
  2. `pr/grade-fina` + `pr/grade-adiada`: `sim.celulas.zona` e `sim.celulas.piso` deixam de existir (substituídos por blocos 8×8 em `valores`/`feitas`); com `adiarCelulas: true`, leitura direta de `sim.celulas.valores` antes do preenchimento vê `0` em células ainda não confirmadas (consultas públicas `emCimaDoPiso`/`turboEmbaixo`/`direcoesDaPista` permanecem 100% iguais).
  3. `pr/preparar-pista`: mutar `pista` (ex.: `largada`, `paredes`, `caixas`, `zonas`, `pisos`, `rotores`) ou `sim.grade*` após a 1ª corrida usa o preparo em cache na corrida seguinte (`pista.tamanhoDaBolinha` continua dinâmico).
  4. `pr/worker-testar`: `continuarBatalhaNaPagina` preserva `sim` e continua bit a bit igual à v2.97 (15/15), mas recria os objetos `sim.bolinhas[i]` (copiando apenas `b.skin`); chamar `derrubarBlocos` ou `eliminar` sobre o retrato antes da transição lança `TypeError`.

## O que não foi provado

O `arena.js` do Felps é privado. Não há como provar:
- leitura/escrita direta de campos internos (`sim.celulas.zona`/`piso`, `sim.grade*` mutada no local, `sim.leituraDoPasso`, `sim.pecas` etc.);
- mutação de propriedades estruturais da mesma `pista` entre corridas (ou de `rotores`/`PAS_RAPIDAS.fracao` no meio da corrida sem limpar `sim.casasDasRoletas`);
- guarda de referência aos objetos `sim.bolinhas[i]` ou propriedades extras em `b` antes da transição do Worker (`continuarBatalhaNaPagina` só copia `b.skin`);
- desenho visual no navegador (Canvas 2D / WebGL 3D) de elementos próprios da arena (`pista.contornos`, `d.anelCaiuEm`, camadas extras de batalha).
