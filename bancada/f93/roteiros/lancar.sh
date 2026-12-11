#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
etapa=$1
shift
cat /proc/loadavg
awk '{exit !($1 <= 60)}' /proc/loadavg
if rg -q '^gude\t' "$HOME/liderancas/carga.tsv"; then
  rg '^gude\t' "$HOME/liderancas/carga.tsv"
  exit 75
fi
systemd-run --user --unit="gude-f93-$etapa" --collect --working-directory="$PWD" \
  -p "StandardOutput=append:$p/log/$etapa-unidade.log" -p "StandardError=append:$p/log/$etapa-unidade.err" \
  /usr/bin/bash "$p/unidade.sh" "$etapa" "$@"
