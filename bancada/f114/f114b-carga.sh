#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
carga=~/liderancas/carga.tsv
id=gude-f114b-$etapa-$$
exec 9>"$carga.lock"
while true; do
  flock -x 9
  if awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg &&
     awk -F '\t' '$1=="gude" { ocupada=1 } END { exit ocupada }' "$carga"; then
    cat /proc/loadavg >&2
    break
  fi
  flock -u 9
  timeout 30 sleep 30 || true
done
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F114b $etapa" "$$" >> "$carga"
flock -u 9
"$@" 9>&-
