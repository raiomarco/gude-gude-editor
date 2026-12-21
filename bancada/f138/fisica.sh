#!/bin/bash
set -eu
alvo=${1:?Uso: fisica.sh <caminho-repo>}
raiz=$(cd "$(dirname "$0")/../.." && pwd)
cd "$raiz"
for ref in bancada/referencia-d0b95ec*.json; do
  node bancada/conferir.mjs comparar "$alvo" "$ref"
done
