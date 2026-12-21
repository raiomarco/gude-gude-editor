#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
carga=~/liderancas/carga.tsv
id=gude-f125-$etapa-$$
exec 9>"$carga.lock"
while true; do
  flock -x 9
  if awk 'NR == 1 { exit ($1 > 60) }' /proc/loadavg &&
     awk -F '\t' '$1=="gude" { ocupada++; if ($2 ~ /gude-f125-/) propria=1 } END { exit (ocupada>=2 || propria) }' "$carga"; then
    cat /proc/loadavg >&2
    break
  fi
  flock -u 9
  timeout 5 sleep 5 || true
done
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F125 $etapa" "$$" >> "$carga"
flock -u 9
"$@" 9>&-
