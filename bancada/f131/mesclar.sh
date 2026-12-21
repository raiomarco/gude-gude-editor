#!/usr/bin/bash
# Reconstrução sem checkout dos merges feitos no HEAD destacado da v2.97.
set -euo pipefail
autor=$(git show -s --format='%an <%ae>' e55561d4)
anterior=7a0641a3
while IFS=$'\t' read -r commit pais arvore data assunto; do
  read -r um dois <<< "$pais"
  [[ $um == "$(git rev-parse "$anterior")" ]]
  [[ $(git merge-tree --write-tree "$um" "$dois") == "$arvore" ]]
  obtido=$(printf 'tree %s\nparent %s\nparent %s\nauthor %s %s -0300\ncommitter %s %s -0300\n\n%s\n' \
    "$arvore" "$um" "$dois" "$autor" "$data" "$autor" "$data" "$assunto" | git hash-object -t commit -w --stdin)
  [[ $obtido == "$commit" ]]
  anterior=$obtido
done < bancada/f131/dados/mesclas.tsv
