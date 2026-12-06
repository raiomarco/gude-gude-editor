#!/usr/bin/bash
set -euo pipefail
corrigida=${1:?Candidata}
for branch in pr/{diagnostico-testar,reuso-editor,montagem-editor,ima-editor,codificar,grade-fina,preparar-pista,desenho-cache,leituras-rapier,portais}; do
  head=$(git rev-parse --verify "refs/heads/$branch^{commit}")
  for worker in "$corrigida" 1edac0c; do
    status=0
    resultado=$(git merge-tree --write-tree "$worker" "$head") || status=$?
    (( status <= 1 )) || exit "$status"
    printf '%s\t%s\t%s\t%s\n' "$branch" "$head" "$(git rev-parse "$worker")" "$status"
    if (( status == 1 )); then
      sed -n 's/^CONFLICT /  CONFLICT /p' <<< "$resultado"
    fi
  done
done
