#!/usr/bin/bash
set -euo pipefail
t=$1 etapa=$2
shift 2
cd "$t"
while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do timeout 30 sleep 30 || true; done
systemd-run --user --unit="gude-r8c-$etapa" --collect --working-directory="$t" -p StandardOutput="append:$t/$etapa.log" -p StandardError=inherit /usr/bin/bash "$t/r/carga.sh" "$etapa" "$@"
