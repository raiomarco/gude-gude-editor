set -euo pipefail
t=$1
shift
cd "$t"
for etapa in "$@";do
  case "$etapa" in
    pages) cmd=(bash "$t/r/pages.sh" "$t");;
    extras) cmd=(bash "$t/r/executar-extras.sh" "$t");;
    sondar) cmd=(bash "$t/r/sondar.sh" "$t");;
    matriz) cmd=(bash "$t/visual/r/serie.sh" "$t/visual");;
  esac
  while ! awk '{exit ($1>60)}' /proc/loadavg || grep -q '^gude[[:space:]]' ~/liderancas/carga.tsv; do timeout 30 sleep 30 || true; done
  systemd-run --user --wait --unit="gude-r8c-$etapa" --collect --working-directory="$t" -p StandardOutput="append:$t/$etapa.log" -p StandardError=inherit /usr/bin/bash "$t/r/carga.sh" "$etapa" "${cmd[@]}" || echo "$etapa falhou"
done
