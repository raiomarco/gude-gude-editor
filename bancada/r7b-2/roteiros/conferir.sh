#!/bin/bash
# t contém as árvores criadas por preparar.sh. A pasta de saída deve ser separada.
set -euo pipefail
t=${1:?pasta das árvores}
e=${2:?pasta de saída}
r=$(realpath "$(dirname "$0")")
mkdir -p "$e"
cd "$t"
for ref in bancada/referencia-d4de034*.json; do
  echo "$ref"
  node bancada/conferir.mjs comparar "$t/codificar" "$ref"
done > "$e/fisica.txt" 2>&1
node "$t/codigos.mjs" "$t" > "$e/codigos.jsonl"
for id in pr codificar; do
  node "$t/ligacao.mjs" "$t" "$id" > "$e/ligacao-$id.jsonl"
done
node "$r/modos.mjs" "$t" > "$e/modos.jsonl"
