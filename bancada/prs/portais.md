# Consulta só os portais próximos quando o passo fica na mesma célula

## Rodada 4 — v2.7

Base v2.7 sem mudança relevante para este PR. O conferidor reproduziu as assinaturas e o estado da física nos casos de portal, Apocalipse, bumper e caixa e na largada do checkpoint da Maratona. A prova específica confirmou portadas, posição e velocidade, inclusive no fundo do portão e com a saída caída.

Dados e comandos em `bancada/provas-0741412/` na branch `bancada-2.7`.

## Rodada 3 — v2.5

Base `d2f2987`. **Complementar.** Atualizado no fork em `966c28f`.

`prepararPecasPerto` indexa bumpers, caixas, funis, canhões e postes. O laço dos portais continua percorrendo a lista inteira. A grade do PR devolve os candidatos em ordem, inclusive para a captura nova no fundo. Aplicação textual limpa em `fisica.js`. A caixa da grade passou a incluir a área atrás do portão e a linha de travessia.

**A/B em 03/12/2026.** 10 portais 4,87 → 4,31 ms/passo. 100 portais 7,67 → 4,05 ms/passo, redução de 47,2%. Controle sem portais 4,12 → 4,21 ms/passo. Cima1 com 1.000 bolinhas, três pares, 100 passos de aquecimento e 200 medidos. Load1 do lote 3,66–5,08 nas leituras registradas.

**Prova.** 43 casos de física. 12 ensaios com a grade de portais ativa, incluindo o fundo em outra célula e a saída derrubada.

Os dados brutos e as cargas estão em `bancada/provas-d2f2987/` na branch `bancada-2.5`.

## Histórico — v2.0

Com oito portais ou mais, a grade lista os candidatos na ordem da pista. Quando o deslocamento atravessa células, vale a lista inteira. O cruzamento, o sentido, a queda dos blocos e o primeiro par válido usam as regras da v2.0.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **10 portais 4,39 → 4,00 ms/passo, 100 portais 7,39 → 4,09 ms/passo.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 2,65–3,01 / 3,45–3,49 / 3,43–3,44.

Mediana dos p50, cima1 com 1.000 bolinhas. Três pares, 100 passos de aquecimento e 200 medidos.

**Prova.** Os 26 casos das três referências da v2.0 deram as mesmas assinaturas. `bancada/portais-pr.mjs` acrescenta dez provas com a grade ativa, incluindo disputa de portais, primeiro no sentido contrário, ponta, célula negativa, travessia entre células e queda de cada extremidade.

**Reversão.** `git revert 5e1b149`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
