#!/usr/bin/bash
set -eu
base=$(git rev-parse 0741412)
candidata=$(git rev-parse "${1:-pr/testar-ciclo}")
export GIT_AUTHOR_NAME='Bancada GUDE GUDE' GIT_AUTHOR_EMAIL='bancada@localhost'
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"

arquivos_em_conflito() {
  printf '%s\n' "$1" | awk 'NR == 1 { next } !NF { exit } { printf "%s%s", sep, $0; sep=", " }'
}

printf 'branch\tsha\tresultado\tarquivos\n'
while read -r ref sha; do
  [[ $ref != pr/testar-ciclo ]] || continue
  if ! integrada=$(git merge-tree --write-tree --name-only "$base" "$sha"); then
    printf '%s\t%s\tjá conflita com a v2.7\t%s\n' "$ref" "$sha" "$(arquivos_em_conflito "$integrada")"
    continue
  fi
  # Reaplica cada branch sobre a v2.7 e compara sua árvore com a candidata.
  reaplicado=$(git commit-tree "$integrada" -p "$base" -m "Prova local de integração de $ref")
  if combinada=$(git merge-tree --write-tree --name-only "$candidata" "$reaplicado"); then
    printf '%s\t%s\tlimpo\t\n' "$ref" "$sha"
  else
    printf '%s\t%s\tconflito com Testar\t%s\n' "$ref" "$sha" "$(arquivos_em_conflito "$combinada")"
  fi
done < <(git for-each-ref --format='%(refname:short) %(objectname)' refs/heads/pr/)
