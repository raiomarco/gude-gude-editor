#!/usr/bin/bash
set -eu
t=$1
taskset -c 8 node micro.mjs "$t" paridade >dados/paridade.jsonl
if awk '{exit $1>=10}' /proc/loadavg; then bash ganho.sh "$t" || echo "Aguardar carga"; fi
bash fisica.sh "$t" canhao
bash serie.sh "$t" f73 cortes r5 checkpoints
bash controles.sh "$t"
