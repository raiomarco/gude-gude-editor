#!/usr/bin/bash
set -euo pipefail
mapfile -t refs < <(git ls-remote --heads origin 'refs/heads/v295/*' | sort -k2)
printf 'Base %s\n' "$(git rev-parse b340a53)"
for ((i=0;i<${#refs[@]};i++)); do
  IFS=$'\t' read -r a ref_a <<< "${refs[i]}"
  git cat-file -e "$a^{commit}"
  for ((j=i+1;j<${#refs[@]};j++)); do
    IFS=$'\t' read -r b ref_b <<< "${refs[j]}"
    git cat-file -e "$b^{commit}"
    status=0
    resultado=$(git merge-tree --write-tree "$a" "$b") || status=$?
    printf '%s %s saída=%s\n%s\n' "${ref_a#refs/heads/}" "${ref_b#refs/heads/}" "$status" "$resultado"
  done
done
