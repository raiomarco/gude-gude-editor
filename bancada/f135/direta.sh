#!/bin/bash
# Árvore efêmera, sem criar refs nem tocar no índice da cópia de trabalho.
set -eu
produto=${1:-v297/lados-adiados}
base=d0b95eca
reuso=origin/pr/reuso-editor
export GIT_INDEX_FILE="$PWD/indice-f135"
git read-tree "$base"
git diff "$reuso" "$produto" -- blocos.js codigo.js | git apply --cached
blob=$(git show "$base":editor.js | sed '/analise = montarPista(rascunho, { quantas: 1000, campo:/s/1000, campo/1000, lados: false, campo/' | git hash-object -w --stdin)
git update-index --cacheinfo 100644,"$blob",editor.js
git diff --cached "$base" -- editor.js
direta=$(git commit-tree "$(git write-tree)" -p "$base" -m 'Prova direta sem reuso')
git merge-tree --write-tree "$direta" "$reuso" || {
  git show "$(git merge-tree --write-tree "$direta" "$reuso" | head -1)":editor.js | grep -A10 '^<<<<<<<'
}
