# Reutiliza os vetores de leitura do Rapier

Durante o passo da física, usa um só objeto JavaScript para ler posição e velocidade e lê o ângulo direto do retorno do Rapier. O portal usa a velocidade que acabou de ler. O Wasm embutido continua sendo o mesmo.

**A/B oficial em 03/12/2026.** v2.0 → PR isolado. **cima1 4,77 → 3,93 ms/passo, cima4 9,19 → 4,76 ms/passo.**

surge (i9-13980HX), Node 26.13.1 na CPU 14. Load de 1/5/15 min 3,34–4,17 / 3,83–4,02 / 3,51–3,56.

Medianas do custo médio, 1.000 bolinhas e três pares de 8 s com processos novos.

**Prova.** `bancada/conferir.mjs` verificou as três referências `referencia-6e572f1*.json`. Os 26 casos tiveram os mesmos resumos, contadores e assinaturas, incluindo portal, canhões e Apocalipse.

**Reversão.** `git revert a250205`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
