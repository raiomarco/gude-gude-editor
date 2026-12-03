# Reutiliza os vetores de leitura do Rapier

Durante o passo da física, usa um só objeto JavaScript para ler posição e velocidade e lê o ângulo direto do retorno do Rapier. O portal usa a velocidade que acabou de ler. O Wasm embutido continua sendo o mesmo.

**A/B.** Surge (i9-13980HX, RTX 4090 Laptop), Node 26.13.1 na CPU 2, 1.000 bolinhas, três pares intercalados de 8 s em processos novos. Mediana do custo médio de **6,51 → 5,19 ms/passo** na cima1 e **12,04 → 6,44 ms/passo** na cima4. Load de cinco minutos de 10,02 a 10,38.

**Prova.** `bancada/conferir.mjs` verificou as três referências `referencia-6e572f1*.json`. Os 26 casos tiveram os mesmos resumos, contadores e assinaturas, incluindo portal, canhões e Apocalipse.

**Reversão.** `git revert a250205`. **PR #1.** Sem conflito novo. O PR #1 local já conflita com a v2.0 em `editor.js`.
