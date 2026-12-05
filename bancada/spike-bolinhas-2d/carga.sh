#!/usr/bin/bash
set -eu
carga="$HOME/liderancas/carga.tsv"
registro="gude-spike8-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tSpike 8 bolinhas 2D (Chromium 12–13, Node 19)\t8\t%s' "$registro" "$(date -Iseconds)" "$$")"
taskset -c 19 node "$(dirname "$0")/medir.mjs" "$@"
