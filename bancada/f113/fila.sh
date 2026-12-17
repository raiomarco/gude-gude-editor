#!/usr/bin/bash
set -euo pipefail
t=$1
shift
cd "$t"
for etapa in "$@"; do
  case "$etapa" in
    memoria|controles)
      while ! awk -v etapa="$etapa" '{exit ($1>60 || (etapa=="memoria" && $1>=10))}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do sleep 10; done
      systemd-run --user --wait --unit="gude-f113-$etapa" --collect --working-directory="$t" -p StandardOutput="append:$t/$etapa.log" -p StandardError=inherit /usr/bin/bash "$t/r/carga.sh" "$etapa" bash "$t/aud/bancada/f113/$etapa.sh" "$t";;
    *) bash "$t/r/fila.sh" "$t" "$etapa";;
  esac
done
