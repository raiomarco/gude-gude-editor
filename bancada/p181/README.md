# P181: integração final dos 24 PRs em Node (25/12/2026, surge)

- **Base (V):** v2.97, `d0b95eca`
- **Junção isolada Grade nova + Worker:** `v297/junta-magra-worker`, `a069e373` (`c7f8fc07` + `aee08f36`)
- **Árvore final (N):** `aud/integracao-32`, `d9377623` — montada do zero sobre `d0b95eca` com os 24 PRs da lista final (trocando `pr/grade-adiada` por `v297/grade-magra` `c7f8fc07`, e deixando de fora `pr/passo-js`, `pr/grade-adiada` `09f9820c`, `pr/gosma`, `pr/quadro-recorte`, `pr/checkpoint-lugares` e `pr/desenho-cache` `ecbcdcdb`).
- **Conferência de árvore:** 24/24 SHAs são ancestrais de `d9377623`; 0/6 excluídos são ancestrais; `GradePlana` e `marcarAtalhosDasCelulas` não existem no código.

## Receita da junção `v297/grade-magra` + `pr/worker-testar` (`externo.js`)

Só `externo.js` tem conflito (2 blocos); nenhum outro arquivo precisa mudar para a junção:

1. Antes de `fecharMotorDoTeste`, manter `let pararDePreencher = null` e `function preencherNaFolga(sim)` da `v297/grade-magra` (`c7f8fc07`).
2. Em `montarSimulacaoDoTeste(manterCamera, opcoes)` (caminho da página), chamar `pararDePreencher?.();` antes de `liberar(teste.sim)` e passar `{ ...opcoes, adiarCelulas: true }` para `criarSimulacao`.
3. Em `recomecarNoWorker` (`teste-worker.js`), `opcoes` segue sem `adiarCelulas`: no Worker a grade fina nasce cheia de uma vez; na página (sem `?worker=1`, batalha, ou fallback após erro do Worker), `mostrarSimulacaoDoTeste` liga `if (sim.completarCelulas) preencherNaFolga(sim)` (o retrato do Worker não tem `completarCelulas`).
4. `pararDePreencher?.()` fica em dois pontos: topo de `montarSimulacaoDoTeste` (remontar/recomeçar) e em `sairDoTeste` (sair), além de zerar `pararDePreencher = null` quando o preenchimento conclui.

## Conflitos na montagem de `aud/integracao-32` (`d9377623`)

Apenas 2 conflitos, resolvidos sem alterações fora das junções:

1. `pr/codificar-rapido` (`36beffbc`) em `blocos.js`: assinatura de `montarPista` manteve `reuso = false` (`pr/arrasto-reuso`) junto com `ate = null` (`pr/codificar-rapido`), preservando o bloco `LISTAS_DAS_PECAS`/`pecasGuardadas`/`temEstado`.
2. `pr/worker-testar` (`aee08f36`) em `externo.js`: dois blocos resolvidos exatamente pela receita de `v297/junta-magra-worker` (`a069e373`).

## Ajuste de roteiro em `j169/caso.mjs`

Sem `pr/passo-js`, `cima3` caiu para 392 fatias (`orcamento = 2`), fazendo o relógio sintético do modo sem `requestIdleCallback` (`tique = 2 / orcamento = 1`) descontar 1 ms entre `const ate = performance.now() + 3` e `prazo.timeRemaining() > 2`, travando `3 - 1 > 2` em `false` (mesmo no PR `c7f8fc07` sozinho, com física 100% idêntica). Ajustado para `tique = 2 / (orcamento + 2)` em `bancada/p181/j169/caso.mjs`; todos os 13/13 controles seguiram acusando.

## Resultados (Node v26.15.0, surge, `systemd-run --user --slice=app-carga.slice --scope -q`, <= 4 processos, `load1 <= 60`)

| Prova | Rodados | Iguais | Controle na árvore alvo |
|---|---:|---:|---|
| Worker + Grade isolada (`v297/junta-magra-worker` `a069e373`, J169) | 60 casos | 60/60 | 13/13 plantios acusaram |
| Worker + Grade final (`aud/integracao-32` `d9377623`, J169) | 60 casos | 60/60 | 13/13 plantios acusaram |
| Física 8 referências (`conferir-cache.mjs --refazer`) | 57 casos (17 unid.) | 57/57 | K3 (atrito 0,30001): acusou |
| Ciclos 22 pistas — `cheia` (`ciclos.mjs`) | 22 pistas (82.740 passos, 110.040 comp.) | 22/22 | `m-preencher`: acusou |
| Ciclos 22 pistas — `sorteio` (`ciclos.mjs`) | 22 pistas (82.740 passos, 110.040 comp., 168.600 conf., 11.448 2 sims parciais) | 22/22 | `m-preencher` e `m-zona`: 2/2 acusaram |
| Ciclos 22 pistas — `nunca` (`ciclos.mjs`) | 22 pistas (82.740 passos, 110.040 comp., 206.321 conf., 11.700 2 sims parciais) | 22/22 | `m-zona`: acusou |
| Célula a célula 22 pistas (`celulas.mjs`) | 22 pistas (11.440.696 células confirmadas) | 22/22 | 5/5 (`m-zona`, `m-piso`, `m-vizinha`, `m-preencher`, `m-linha`): acusaram |
| Roletas (`pas-sorteio.mjs`) | 4.000 cenas (75.643 empurrões, 8.824 trocas) | 4.000/4.000 | `--sem-novas` (1/4.000) e `MUT=borda` (4/4.000): 2/2 acusaram |
| Editor sequências (`f147-v297`) | 85 unid. (1.002 seq., 13.026 passos, 33.936 quadros) + 4 física + 1 dirigidos | 90/90 | E1–E7 + E5 dirigidos + E7 física: 14/14 acusaram |
| Editor corridas (`f147-v297/corrida.mjs`) | 10 pistas × 24 = 240 corridas | 240/240 | K3 em `cima1`: 24/24 acusaram |
| Editor tecla segurada (`f149` + `f151`) | 81 unid. (248 seq., 15.465 ev., 6.365 quadros, 41.068 linhas + dirigido) | 81/81 | E1–E6, X1–X3, D1–D3, D5–D9: 17/17 acusaram (+ 2 sanity V=V) |
| Editor códigos (`codigos/comparar.mjs`) | 22 pistas + 3 aparadas (574 contas, 173 códigos, 326 leituras) | 25/25 | K1 e K2×2: 3/3 acusaram |

## Repetir

```bash
node bancada/p181/preparar.mjs
node bancada/p181/orquestrar.mjs
node bancada/p181/resumo.mjs
```

## O que não foi provado

- Navegador real (Chrome/Safari/WebKit): pixels 2D/3D, `index.html` (`pr/preload`), Web Worker real (`?worker=1`), `requestIdleCallback` real e desempenho em CPU freada.
- Memória em navegador (canvas/Path2D/GPU) e modo Batalha (`sim.batalha` / `continuarBatalhaNaPagina`).
- Outras sementes ou durações além das fixadas nos roteiros.
