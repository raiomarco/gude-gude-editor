#!/usr/bin/bash
set -euo pipefail
temp=${1:?}
aqui=$(cd "$(dirname "$0")" && pwd)
exec "$aqui/carga.sh" fisica taskset -c 28 bash -e -c '
  node "$1" gravar-extra "$2/v27" "$2/fisica.json" cima1/200/60 cima4/200/60 diagonal-200/200/60 --v2
  node "$1" comparar "$2/candidata" "$2/fisica.json"
' f67 "$aqui/../conferir.mjs" "$temp"
