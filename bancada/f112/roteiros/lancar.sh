#!/usr/bin/bash
set -euo pipefail
cd "$(dirname "$0")/../../.."
r=$PWD/bancada/f112/roteiros
etapa=${ETAPA:-fisica}
[[ $etapa == fisica || $etapa == passo || $etapa == criar || $etapa == indices || $etapa == repetir ]]
if [[ ${1:-} != unidade ]]; then
  while ! awk '{exit ($1>=10)}' /proc/loadavg; do sleep 5; done
  uptime
  exec systemd-run --user --unit=gude-f112-"$etapa" --collect --setenv=ETAPA="$etapa" --working-directory="$PWD" \
    -p MemoryMax=4G -p AllowedCPUs=8-15 /usr/bin/bash "$r/lancar.sh" unidade
fi
carga=~/liderancas/carga.tsv
id=gude-f112-$etapa-$$
exec 9>"$carga.lock"
while true; do
  flock -x 9
  if awk '{exit ($1>=10)}' /proc/loadavg &&
     awk -F '\t' '$1=="gude"{ocupada=1} END{exit ocupada}' "$carga"; then break; fi
  flock -u 9
  sleep 5
done
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" 'F112 v2.97' "$$" >> "$carga"
flock -u 9
if [[ $etapa == fisica ]]; then
  bash "$r/fisica.sh" 9>&-
elif [[ $etapa == indices ]]; then
  node "$r/indices.mjs" > bancada/f112/dados/indices.jsonl 9>&-
else
  export TMPDIR=$(mktemp -d /tmp/gude-f112.XXXXXXXX)
  echo "$TMPDIR"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 8-15 node "$r/medir.mjs" 9>&-
fi
