#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
etapa=$1
shift
cat /proc/loadavg
awk '{exit !($1 <= 60)}' /proc/loadavg
if rg -q '^gude\t' "$HOME/liderancas/carga.tsv"; then
  rg '^gude\t' "$HOME/liderancas/carga.tsv"
  exit 75
fi
systemd-run --user ${F96B_SYSTEMD_WAIT:+--wait} --unit="gude-f96b-$etapa" --collect --working-directory="$PWD" \
  -p "StandardOutput=append:$p/log/$etapa-unidade.log" -p "StandardError=append:$p/log/$etapa-unidade.err" \
  /usr/bin/bash "$p/unidade.sh" "$etapa" "$@"
