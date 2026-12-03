#!/usr/bin/bash
set -eu
carga="$HOME/liderancas/carga.tsv"
frente="${GUDE_FRENTE:-f25}"
registro="${frente^^}-camera-$$"
marca() {
  printf '%s\tsurge\tgude-%s\t%s %s (PID %s, load %s)\n' \
    "$(TZ=America/Maceio date --iso-8601=seconds)" "$frente" "$1" "$registro" "$$" "$(cut -d ' ' -f 1-3 /proc/loadavg)"
}
fechar() {
  flock -x "$carga.lock" bash -c 'sed -i "/^gude-gude[[:space:]]$1[[:space:]]/d" "$2"; printf "%s\n" "$3" >> "$2"' carga "$registro" "$carga" "$(marca fim)"
}
trap fechar EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n%s\n" "$2" "$3" >> "$1"' carga "$carga" "$(marca início)" \
  "$(printf 'gude-gude\t%s\t%s\tBancada da câmera (Chromium 16–17, Node 18)\t%s\t%s' "$registro" "$(TZ=America/Maceio date --iso-8601=seconds)" "${GUDE_MINUTOS:-${F25_MINUTOS:-15}}" "$$")"
taskset -c 18 node "$@"
