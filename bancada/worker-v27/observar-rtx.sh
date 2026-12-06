#!/usr/bin/bash
set -euo pipefail
recibo=${1:?Informe o arquivo para registrar a janela livre}
fila="$HOME/liderancas/carga.tsv"
inicio=$(date -Is)
inicioMonotonico=$SECONDS
while :; do
  estado=0
  flock -s "$fila.lock" rg -q 'gude-f51' "$fila" || estado=$?
  if (( estado != 1 )); then
    echo 'A janela livre foi interrompida ou a fila não pôde ser lida.' >&2
    exit 1
  fi
  if (( SECONDS - inicioMonotonico >= 600 )) && awk 'NR == 1 { exit !($1 < 60) }' /proc/loadavg; then
    printf '%s %s\n' "$inicio" "$(date -Is)" > "$recibo"
    exit
  fi
  sleep 1
done
