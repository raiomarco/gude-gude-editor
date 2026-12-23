#!/bin/bash
# F150: extrai as árvores das provas. uso, na raiz do clone: bash bancada/f150/arvores.sh <pasta>
# v297 e candidata; pr-<nome> = o PR como está; mais-<nome> = o PR com a candidata mesclada (sai com erro se conflitar).
set -eu
P=$1; C=${2:-origin/v297/solta-imagens}
G=$(git rev-parse --path-format=absolute --git-common-dir); T=$(mktemp -d); trap 'rm -r "$T"' EXIT
export GIT_ALTERNATE_OBJECT_DIRECTORIES="$G/objects" GIT_OBJECT_DIRECTORY="$T"   # (as mesclas não ficam no repositório)
tirar() { mkdir -p "$P/$2"; git archive "$1" | tar -x -C "$P/$2"; }
tirar d0b95eca v297; tirar "$C" candidata
for b in desenho-cache reuso-editor; do
  tirar "origin/pr/$b" "pr-$b"
  a=$(git merge-tree --write-tree "$C" "origin/pr/$b"); tirar "$a" "mais-$b"
done
ls "$P"
