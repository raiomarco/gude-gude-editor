#!/usr/bin/bash
set -euo pipefail
E=bancada/r6b2/evidencias
base=b340a53
nomes=(leituras-rapier montagem-editor reuso-editor avisos-indice)
origens=(leituras-rapier montagem-editor reuso-editor avisos-indice-2)
printf 'porte\tsha\torigem\tsha_origem\n' > "$E/refs.tsv"
: > "$E/diff-stat.txt"
for i in "${!nomes[@]}"; do
  ref=v295/${nomes[i]}
  origem=origin/v29/${origens[i]}
  sha=$(git rev-parse "$ref")
  printf '%s\t%s\t%s\t%s\n' "$ref" "$sha" "$origem" "$(git rev-parse "$origem")" >> "$E/refs.tsv"
  test "$(git merge-base "$base" "$sha")" = "$(git rev-parse "$base")"
  test "$(git ls-remote --heads origin "refs/heads/$ref" | cut -f1)" = "$sha"
  printf '\n%s\n' "$ref" >> "$E/diff-stat.txt"
  git diff --stat "$base" "$ref" >> "$E/diff-stat.txt"
done
mapfile -t refs < <(git for-each-ref --format='%(refname:short)' refs/remotes/origin/v295)
: > "$E/merge-tree.txt"
for i in "${!refs[@]}"; do
  for ((j=i+1; j<${#refs[@]}; j++)); do
    status=0
    arvore=$(git merge-tree --write-tree "${refs[i]}" "${refs[j]}") || status=$?
    printf '\n%s + %s\tstatus=%s\n%s\n' "${refs[i]}" "${refs[j]}" "$status" "$arvore" >> "$E/merge-tree.txt"
    if (( status > 1 )); then exit "$status"; fi
  done
done
