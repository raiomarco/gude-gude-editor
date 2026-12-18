#!/usr/bin/bash
set -euo pipefail
for n in recorte-morto canhao-indice pouso-cache quedas-cursor; do
  sha=$(git rev-parse "v297/$n")
  [[ $(git rev-parse "$sha^") == "$(git rev-parse d0b95ec)" && $(git diff --name-only d0b95ec "$sha") == desenho.js ]]
  for pr in codificar grade-fina preparar-pista montagem-editor desenho-cache reuso-editor worker-testar lados-faixas batalha-vetor; do
    head=$(git rev-parse "origin/pr/$pr")
    tree=$(git merge-tree --write-tree "$sha" "$head")
    printf '%s\t%s\t%s\t%s\t%s\n' "$n" "$sha" "$pr" "$head" "$tree"
  done
done
