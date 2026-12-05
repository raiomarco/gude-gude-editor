#!/usr/bin/bash
set -eu
carga="$HOME/liderancas/carga.tsv"
registro="gude-spike-bolinhas-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tSpike bolinhas WebGL (Chromium 12–13, Node 19)\t5\t%s' "$registro" "$(date -u --iso-8601=seconds)" "$$")"
taskset -c 19 node "$(dirname "$0")/medir.mjs" "$@"
