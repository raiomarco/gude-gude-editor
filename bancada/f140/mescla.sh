#!/bin/bash
set -eu
a=v297/codificar-rapido
b=v297/codigo-guardado
prs=(grade-adiada codificar grade-fina preparar-pista montagem-editor desenho-cache reuso-editor worker-testar lados-faixas batalha-vetor canhao-indice grade-laco setas-caixa cores-canhao passo-js gosma miniatura-cache choques-cache)
for ramo in "$a" "$b"; do
  for p in "${prs[@]}"; do
    echo "$ramo $p" >&2
    git merge-tree --write-tree "$ramo" "origin/pr/$p" >/dev/null || { git merge-tree --write-tree "$ramo" "origin/pr/$p"; exit 1; }
  done
done
head=d0b95eca
for ref in "${prs[@]/#/origin/pr/}" "$a" "$b"; do
  echo "$ref $(git rev-parse "$ref")" >&2
  if ! tree=$(git merge-tree --write-tree "$head" "$ref"); then
    # Conflito anterior a A e B. Só aceite o conflito conhecido nos dois PRs.
    [[ $ref = origin/pr/worker-testar && $(grep -c '^CONFLICT' <<<"$tree") = 1 ]]
    echo "$tree" >&2
    bruto=${tree%%$'\n'*}
    fonte=$(git show "$bruto:externo.js" | sed '/^<<<<<<< /,/^=======$/d; /^>>>>>>> /d; s/return { quantas, semente, lugares };/return { quantas, semente, lugares, adiarCelulas: noCheckpoint() };/')
    grep -q 'adiarCelulas: noCheckpoint()' <<<"$fonte"
    node --input-type=module --check <<<"$fonte"
    blob=$(git hash-object -w --stdin <<<"$fonte")
    tree=$(git ls-tree "$bruto" | sed "s/^100644 blob [a-f0-9]*\texterno.js$/100644 blob $blob\texterno.js/" | git mktree)
    [[ $(git rev-parse "$tree:externo.js") = "$blob" ]]
  fi
  head=$(git commit-tree "$tree" -p "$head" -p "$ref" -m "Conferência local F140")
done
echo "$head"
