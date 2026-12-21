#!/usr/bin/bash
set -euo pipefail
t=/tmp/gude-f131
a=$PWD/bancada/f131
etapa=$1
shift
while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do sleep 15; done
systemd-run --user --unit="gude-f131-$etapa" --collect -p AllowedCPUs=8-15 -p CPUQuota=800% --working-directory="$t" -p StandardOutput="append:$t/$etapa.log" -p StandardError=inherit /usr/bin/bash "$a/carga.sh" "$etapa" bash "$a/$etapa.sh" "$t" "$a" "$@"
