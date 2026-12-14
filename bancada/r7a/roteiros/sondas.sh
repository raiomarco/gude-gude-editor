#!/bin/bash
# Rode logo depois de mesclas.py. O primeiro ensaio deve reproduzir a falha do PR 7.
set -eu
m=${1:?diretório das mesclas}
b=${2:?diretório bancada que contém o conferidor}
if node "$b/conferir.mjs" comparar "$m/7" "$b/referencia-d4de034-v296.json" >"$m/pr7-leitura.txt" 2>&1; then
  echo "A leitura compartilhada não reproduziu a falha" >&2
  exit 1
fi
grep -q 'at Object.depois' "$m/pr7-leitura.txt"
cp "$m/7/corrigida.js" "$m/7/fisica.js"
for pr in 7 8 9 89; do
  for v in 295 296; do
    echo "PR ${pr/89/8+9}, v$v"
    node "$b/conferir.mjs" comparar "$m/$pr" "$b/referencia-d4de034-v$v.json"
  done
done
