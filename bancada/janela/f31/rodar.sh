#!/usr/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
carga="$HOME/liderancas/carga.tsv"
registro="gude-f31-$$"
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tF31: Chromium 12–13,16–19, Node 21\t20\t%s' "$registro" "$(date --iso-8601=seconds)" "$$")"
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 21 node medir.mjs "$@"
