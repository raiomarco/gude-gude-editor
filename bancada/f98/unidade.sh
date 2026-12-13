#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
mkdir -p dados
until awk 'NR==1 {exit ($1>60)}' /proc/loadavg; do sleep 10 & wait $!; done
systemd-run --user --unit="gude-f98-$etapa" --collect --working-directory="$PWD" --wait --pipe \
 bash "$PWD/carga.sh" "$etapa" "$@" > "dados/$etapa.jsonl" 2> "dados/$etapa.err"
