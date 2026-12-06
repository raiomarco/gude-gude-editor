#!/usr/bin/bash
set -euo pipefail
temp=${1:?}
aqui=$(cd "$(dirname "$0")" && pwd)
conferir="$aqui/../conferir.mjs"
exec "$aqui/carga.sh" fisica taskset -c 28 bash -e -c '
  node "$1" gravar-extra "$2/v27" "$2/fisica.json" cima1/200/60 cima4/200/60 diagonal-200/200/60 --v2
  for lado in base preparo wasm; do
    printf "%s\n" "$lado"
    node "$1" comparar "$2/$lado" "$2/fisica.json"
  done
' f64 "$conferir" "$temp"
