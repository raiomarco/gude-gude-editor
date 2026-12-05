#!/usr/bin/bash
set -eu
carga="$HOME/liderancas/carga.tsv"
registro="gude-spike11-$$"
recursos="Chromium 28–31, Node 21"
peso=5
if [[ $1 == --node ]]; then
  recursos="só Node 21"
  peso=1
fi
fechar() {
  flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tSpike 11 (%s)\t%s\t%s' "$registro" "$(date --iso-8601=seconds)" "$recursos" "$peso" "$$")"
if [[ $1 == --node ]]; then
  shift
  taskset -c 21 node "$@"
else
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 21 node "$(dirname "$0")/medir.mjs" "$@"
fi
