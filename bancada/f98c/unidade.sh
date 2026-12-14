#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
mkdir -p dados
# Dê a vez à unidade de ganho ou de repetição que já está na fila do GUDE.
if [[ $etapa == r5-* || $etapa == f73-* ]] && systemctl --user is-active -q gude-f98c-ganho-{a,b}.service "gude-f98c-lote-*.service"; then
  sleep 6 & wait $!
fi
until awk 'NR==1 {exit ($1>60)}' /proc/loadavg; do sleep 10 & wait $!; done
systemd-run --user --unit="gude-f98c-$etapa" --collect --working-directory="$PWD" --wait --pipe \
 bash "$PWD/carga.sh" "$etapa" "$@" > "dados/$etapa.jsonl" 2> "dados/$etapa.err"
