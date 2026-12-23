#!/usr/bin/bash
# Cria as árvores (sem commit) usadas nos lados da campanha:
#   v297w  v2.97, com o Worker da bancada quando a condição usa Worker
#   curto1 / curto2  F121 com o recorte 1 ou 2 px da camada curto demais
set -euo pipefail
v=$1 a=$2
cd "$a/../.."
git rev-parse d0b95eca > "$v/v297w.sha"
git rev-parse 7bf25bc > "$v/v297w.worker"
plantar() {
  local idx=$v/tmp/plantar.idx blob
  git show "$1:desenho.js" > "$v/tmp/desenho.js"
  python3 -I "$a/plantar.py" "$v/tmp/desenho.js" "$2"
  blob=$(git hash-object -w "$v/tmp/desenho.js")
  GIT_INDEX_FILE=$idx git read-tree "$1"
  GIT_INDEX_FILE=$idx git update-index --cacheinfo "100644,$blob,desenho.js"
  GIT_INDEX_FILE=$idx git write-tree
}
for k in 1 2; do
  plantar "$(cat "$v/direita.sha")" $((k + 5)) > "$v/curto$k.sha"
  plantar "$(cat "$v/direita.worker")" $((k + 5)) > "$v/curto$k.worker"
done
