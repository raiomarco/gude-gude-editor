#!/bin/bash
set -eu
raiz=${1:?informe o diretório absoluto dos produtos}
for ramo in a b todos-prod; do
  bash bancada/f140/carga.sh "codigo-$ramo" node bancada/f140/prova.mjs "$raiz" "$ramo"
done
bash bancada/f140/medir.sh "$raiz" >"$raiz/tomadas.jsonl"
node bancada/f140/resumo.mjs "$raiz/tomadas.jsonl"
