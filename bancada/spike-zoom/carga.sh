#!/usr/bin/bash
set -eu
carga="$HOME/liderancas/carga.tsv"
registro="gude-spike-zoom-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tSpike pirâmide (Chromium 16–17, Node 18)\t10\t%s' "$registro" "$(date -u --iso-8601=seconds)" "$$")"
taskset -c 18 node "$(dirname "$0")/medir.mjs" "$@"
