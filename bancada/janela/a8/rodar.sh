#!/usr/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
carga="$HOME/liderancas/carga.tsv"
registro="gude-a8-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tA8: Chromium 4–11, Node 2\t20\t%s' "$registro" "$(date --iso-8601=seconds)" "$$")"
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node medir.mjs "$@"
