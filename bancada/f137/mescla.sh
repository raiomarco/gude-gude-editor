#!/bin/bash
set -eu
cd "$(git rev-parse --show-toplevel)"
base=d0b95eca
candidata=${1:?SHA da v297/choques-cache}
prs=(codificar grade-fina preparar-pista montagem-editor desenho-cache reuso-editor worker-testar lados-faixas batalha-vetor canhao-indice grade-laco setas-caixa cores-canhao passo-js gosma)
merge_ok() {
  local um=$1 dois=$2
  local arvore
  arvore=$(git merge-tree --write-tree "$um" "$dois" 2>&1) || { echo "FALHA merge-tree $um $dois: $arvore"; return 1; }
  echo "$arvore"
}
echo "Candidata $(git rev-parse --short "$candidata") sobre $base"
for pr in "${prs[@]}"; do
  head=$(git rev-parse "origin/pr/$pr")
  tree=$(merge_ok "$candidata" "$head") || exit 1
  echo "OK $pr $(git rev-parse --short "$head") -> ${tree%% *}"
done
pai=$(git rev-parse "$candidata")
for pr in "${prs[@]}"; do
  head=$(git rev-parse "origin/pr/$pr")
  tree=$(merge_ok "$pai" "$head") || exit 1
  data=$(git show -s --format=%ct "$head")
  pai=$(printf 'tree %s\nparent %s\nparent %s\nauthor f137 <f137@local> %s -0300\ncommitter f137 <f137@local> %s -0300\n\nmerge %s\n' "$tree" "$pai" "$head" "$data" "$data" "$pr" | git hash-object -t commit -w --stdin)
  echo "CADEIA +$pr -> $(git rev-parse --short "$pai")"
done
echo "MESCLA_OK $(git rev-parse --short "$pai")"
