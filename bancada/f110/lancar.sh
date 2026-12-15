#!/usr/bin/bash
set -euo pipefail
t=$1
shift
for nome in "$@"; do
  while ! awk 'NR==1{exit ($1>60)}' /proc/loadavg; do sleep 10; done
  systemd-run --user --unit="gude-f110-$nome" --collect --wait --working-directory="$t" \
    /usr/bin/bash "$t/carga.sh" "$nome" taskset -c 8-15 /usr/bin/bash "$t/aud/bancada/f110/serie.sh" "$t" "$nome"
done
