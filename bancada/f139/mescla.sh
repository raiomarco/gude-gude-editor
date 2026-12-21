#!/bin/bash
set -eu
cd "$(git rev-parse --show-toplevel)"
base=d0b95eca
candidata=${1:-v297/checkpoint-filas}
prs=(
  codificar grade-fina preparar-pista montagem-editor desenho-cache reuso-editor
  worker-testar lados-faixas batalha-vetor canhao-indice grade-laco setas-caixa
  cores-canhao passo-js gosma miniatura-cache choques-cache grade-adiada
)
merge_ok() {
  local um=$1 dois=$2 arvore
  arvore=$(git merge-tree --write-tree "$um" "$dois" 2>&1) || {
    echo "FALHA merge-tree $um $dois: $arvore" >&2
    return 1
  }
  echo "${arvore%%$'\n'*}"
}
cand_sha=$(git rev-parse "$candidata")
echo "Candidata $(git rev-parse --short "$cand_sha") ($candidata) sobre $(git rev-parse --short "$base")"
for pr in "${prs[@]}"; do
  head=$(git rev-parse "origin/pr/$pr")
  tree=$(merge_ok "$cand_sha" "$head")
  echo "INDIVIDUAL_OK $pr $(git rev-parse --short "$head") -> ${tree:0:12}"
done

rodar_cadeia() {
  local nome=$1 excluir=$2 pai=$cand_sha pr head tree data
  for pr in "${prs[@]}"; do
    [[ "$pr" == "$excluir" ]] && continue
    head=$(git rev-parse "origin/pr/$pr")
    tree=$(merge_ok "$pai" "$head")
    data=$(git show -s --format=%ct "$head")
    pai=$(printf 'tree %s\nparent %s\nparent %s\nauthor f139 <f139@local> %s -0300\ncommitter f139 <f139@local> %s -0300\n\nmerge %s\n' \
      "$tree" "$pai" "$head" "$data" "$data" "$pr" | git hash-object -t commit -w --stdin)
  done
  echo "CADEIA_OK $nome (sem $excluir) -> commit $(git rev-parse --short "$pai") tree $(git rev-parse --short "$pai^{tree}")"
}

rodar_cadeia "todos-com-worker-testar" "grade-adiada"
rodar_cadeia "todos-com-grade-adiada" "worker-testar"
