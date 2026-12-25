# P174: integração completa dos 28 PRs abertos em Node (25/12/2026, surge)

- **Base (V):** v2.97, `d0b95eca`
- **Árvore nova (N):** `aud/integracao-31`, `0a2a5e7d` — montada do zero sobre `d0b95eca` na mesma ordem de `aud/integracao-28` (`36c9993c`), substituindo as 5 versões antigas (`pr/setas-caixa` `5ed4362a`, `pr/grade-adiada` `09f9820c`, `pr/biblioteca-uma` `0ddd078d`, `pr/montagem-guardada` `6381b853`, `pr/preload` `8480f096`) e somando `pr/pas-casas` (`0099a193`). Branch `FIX` de fora.
- **Conferência de ancestrais:** todos os 28 SHAs são ancestrais de `0a2a5e7d`; nenhuma versão antiga substituída (`c73eca2c`, `7bf0bd0a`, `5b4bc5d8`, `9a5d6bb0`, `d8a0f602`, `36c9993c`, `0a43d3de`) está presente (`ef6ffc9c` permanece apenas por ser ancestral da própria `09f9820c`).

## Conflitos e diferenças para a soma dos PRs

Apenas 2 conflitos, resolvidos sem alterações adicionais fora da junção:

1. `pr/codificar-rapido` (`36beffbc`) em `blocos.js`: assinatura de `montarPista` manteve `reuso = false` (`pr/arrasto-reuso`) junto com `ate = null` (`pr/codificar-rapido`), igual a `fe457c86`.
2. `pr/worker-testar` (`aee08f36`) em `externo.js`: dois hunks resolvidos pela receita de `v297/junta-grade-worker` (`5a65562c`), mantendo `pararDePreencher` e `preencherNaFolga` antes de `fecharMotorDoTeste`, chamando `pararDePreencher?.()` em `montarSimulacaoDoTeste` e passando `adiarCelulas: true` só no caminho da página.

Contra `36c9993c`, só 3 arquivos mudaram: `editor.js` (+1 linha de `6381b853`), `externo.js` (atualização de `09f9820c` + receita `5a65562c`) e `fisica.js` (atualização de `09f9820c` + `0099a193`).

## Resultados (Node v26.15.0, surge, `systemd-run --user --slice=app-carga.slice --scope -q`, <= 4 processos, `load1 <= 60`)

| Prova | Rodados | Iguais | Controle na árvore nova |
|---|---:|---:|---|
| Física 8 referências (`conferir-cache.mjs --refazer`) | 57 casos (17 unid.) | 57/57 | K3 (atrito 0,30001): acusou no passo 1 |
| Física 22 pistas de ciclos (`sorteio`) | 22 pistas (197 corridas, 82.740 passos) | 22/22 | K4 (1 célula errada na grade): acusou |
| Física 22 pistas de ciclos (`nunca`) | 22 pistas (197 corridas, 82.740 passos) | 22/22 | K3 (atrito 0,30001): acusou no passo 1 |
| Roletas (`pas-sorteio.mjs`) | 4.000 cenas (75.643 empurrões, 8.824 trocas) | 4.000/4.000 | `--sem-novas` (1/4.000) e `MUT=borda` (4/4.000): acusaram |
| Worker (`j169/prova.mjs`) | 60 casos (ligado, desligado, falha no meio/abertura, sem RIC, cancelamentos) | 60/60 | 13/13 plantios acusaram |
| Editor sequências (`f147-v297`) | 85 unid. (1.002 seq., 13.026 passos, 33.936 quadros) + 4 física + 1 dirigidos (38 casos) | 90/90 | E1–E7 + E5 dirigidos + E7 física: 14/14 acusaram |
| Editor corridas (`f147-v297/corrida.mjs`) | 10 pistas × 24 = 240 corridas | 240/240 | K3 em `cima1`: 24/24 acusaram |
| Editor tecla segurada (`f149` + `f151`) | 81 unid. (248 seq., 15.465 ev., 6.365 quadros, 41.068 linhas + dirigido) | 81/81 | E1–E6, X1–X3, D1–D3, D5–D9: 17/17 acusaram (+ 2 sanity V=V) |
| Editor códigos (`codigos/comparar.mjs`) | 22 pistas + 3 aparadas (574 contas, 173 códigos, 326 leituras) | 25/25 | K1 (`diagonal-200`, 18 dif.) e K2 (`portal-e-encontro` 15, `tudo-caro` 16): 3/3 acusaram |

Defeito de controle encontrado e consertado: na primeira tentativa de controle do `f147-v297/fisica.mjs`, plantar `K3` (atrito em `fisica.js`) não acusou porque `f147-v297/fisica.mjs` roda a `fisica.js` da base `R` sobre a pista entregue pelo editor da candidata. Substituído por `E7` (tema perdido ao abrir o Testar em `externo.js`), que acusou (`tema: [undefined, "vulcanico"]`).

## Repetir

```bash
node bancada/p174/preparar.mjs
node bancada/p174/orquestrar.mjs
node bancada/p174/resumo.mjs
```

## O que não foi provado

- Navegador real (Chrome/Safari): pixels 2D/3D, `index.html` (`pr/preload`), Web Worker real (`?worker=1`), `requestIdleCallback` real.
- Memória em navegador (canvas/Path2D/GPU) e batalha (`sim.batalha` / `continuarBatalhaNaPagina`).
- Outras sementes ou durações além das fixadas nos roteiros.
