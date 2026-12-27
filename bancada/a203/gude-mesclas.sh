#!/bin/bash
set -eu
for ref in origin/aud/v300-integracao $(git for-each-ref --format='%(refname:short)' refs/remotes/origin/pr/); do
  base=$(git merge-base 4c7ba5b6 "$ref")
  git diff --quiet "$base" "$ref" -- fisica.js && continue
  printf '%s %s ' "$ref" "$(git rev-parse --short "$ref")"
  if out=$(git merge-tree --write-tree --name-only aud/v300-checkpoint "$ref"); then
    echo "limpa $out"
  else
    echo "conflito $out"
  fi
done
