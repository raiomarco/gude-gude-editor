#!/usr/bin/bash
set -euo pipefail
t=${1:?pasta em /tmp} lote=${2:?lote} worker=${3:?0 ou 1} total=${4:?tomadas} sha=$(git rev-parse --verify "${5:-cea94e1}^{commit}")
[[ $t = /tmp/gude-f115.* && $lote =~ ^[a-z0-9-]+$ && $worker =~ ^[01]$ && ! -e $t/$lote.log ]]
mkdir -p "$t/$lote-scripts"
cp bancada/f115/{carga,rodar}.sh bancada/f115/{sonda,repetir,barreira,trocar,vizinho,inteiro}.py "$t/$lote-scripts/"
while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do sleep 15; done
systemd-run --user --unit="gude-f115-$lote" --collect --setenv=PARAR="${PARAR:-0}" --setenv=DPRS="${DPRS:-1 2}" --setenv=INTEIRO="${INTEIRO:-0}" --setenv=VIZINHO="${VIZINHO:-0}" --setenv=TROCAR="${TROCAR:-0}" --setenv=BARREIRA="${BARREIRA:-0}" --setenv=REPETIR="${REPETIR:-0}" --setenv=SONDA="${SONDA:-0}" --working-directory="$PWD" \
  -p StandardOutput="append:$t/$lote.log" -p StandardError=inherit \
  /usr/bin/bash "$t/$lote-scripts/carga.sh" "$lote" bash "$t/$lote-scripts/rodar.sh" "$t" "$lote" "$worker" "$total" "$sha"
