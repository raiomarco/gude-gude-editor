#!/usr/bin/bash
set -euo pipefail
t=${1:?pasta da preparação}
cd "$t"
shift
for etapa in "$@"; do
  while ! awk '{exit ($1<=60 ? 0 : 1)}' /proc/loadavg; do sleep 15; done
  systemd-run --user --wait --unit="gude-f111-$etapa" --collect --working-directory="$t" /usr/bin/bash "$t/r/carga.sh" "$etapa" taskset -c 8-15 /usr/bin/bash "$t/r/$etapa.sh" "$t"
done
