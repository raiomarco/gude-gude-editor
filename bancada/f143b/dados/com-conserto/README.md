# Física da F143b com os dois consertos da revisão

24/12/2026, no buck (M5 Max). D = 05362153 (`v297/grade-folga-2`): 47b467f3 mais o conserto da memória presa ao sair e da fila que falhou no meio. Saída inteira em `tudo.log`; as linhas do `m-zona` são o erro plantado.

`consertos.mjs` prova os dois consertos: `node --expose-gc consertos.mjs <árvore> rapier2d-compat-0.14.0.es.js`. Em 05362153, 0 simulações vivas e a grade igual depois do erro; em 47b467f3, a parte do erro dá «igual à boa false» (a da memória só roda no código novo).
