#!/usr/bin/bash
set -euo pipefail

if [[ ${0##*/} == editor-setas-chromium ]]; then
  unidade="gude-editor-setas-chromium-$$.scope"
  if systemd-run --user --scope --unit="$unidade" -p MemoryMax=4G --quiet taskset -c 4-11 \
    env DBUS_SESSION_BUS_ADDRESS=unix:path=/tmp/gude-editor-setas-sem-dbus "${CHROMIUM_REAL:-/usr/bin/chromium}" "$@"; then
    exit 0
  else
    resultado=$?
    systemctl --user reset-failed "$unidade" 2>/dev/null || true
    exit "$resultado"
  fi
fi

carga=~/liderancas/carga.tsv
registro="editor-setas-$$"
trap 'flock -x "$carga.lock" sed -i "/^gude-gude[[:space:]]$registro[[:space:]]/d" "$carga"' EXIT
flock -x "$carga.lock" bash -c 'printf "%s\n" "$2" >> "$1"' carga "$carga" \
  "$(printf 'gude-gude\t%s\t%s\tEditor setas (%s, Chromium 4–11, Node 2)\t-\t%s' "$registro" "$(TZ=America/Maceio date -Iseconds)" "$1" "$$")"
case "$1" in
  perfil|cadencia) xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 2 node "$(dirname "$0")/editor-setas.mjs" "$@" ;;
  pixels|dados) taskset -c 2 node "$(dirname "$0")/editor-setas.mjs" "$@" ;;
  node) shift; taskset -c 2 node "$@" ;;
  *) exit 2 ;;
esac
