#!/usr/bin/bash
# Experimento de um único ponto da composição. Não cria ref nem troca branch.
set -euo pipefail
t=${1:?diretório temporário}
ref=${2:?cea94e1 ou 96a7ae8}
[[ $ref = cea94e1 || $ref = 96a7ae8 ]]
export GIT_INDEX_FILE="$t/indice-piso-$ref"
trap 'rm -f "$GIT_INDEX_FILE"' EXIT
export GIT_AUTHOR_NAME='Bancada GUDE' GIT_AUTHOR_EMAIL='bancada@localhost'
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME" GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"
export GIT_AUTHOR_DATE='2026-12-18T00:00:00-03:00' GIT_COMMITTER_DATE='2026-12-18T00:00:00-03:00'
git read-tree "$ref"
git show "$ref:desenho.js" | sed 's/const caminho = caminhoDoPisoDoLadrilho(cacheDoPiso, pisos);/const caminho = d.rasterDeCobertura ? caminhoDoPisoDoLadrilho(cacheDoPiso, pisos) : null;/' > "$t/piso-$ref.mjs"
grep -q 'const caminho = d.rasterDeCobertura ? caminhoDoPisoDoLadrilho' "$t/piso-$ref.mjs"
node --check "$t/piso-$ref.mjs"
git update-index --cacheinfo 100644,"$(git hash-object -w "$t/piso-$ref.mjs")",desenho.js
git commit-tree "$(git write-tree)" -p "$ref" -m 'Usa o caminho corrente do piso no raster acelerado'
