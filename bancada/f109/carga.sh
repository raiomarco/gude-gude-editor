#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
carga=~/liderancas/carga.tsv
id=gude-f109-$etapa-$$
exec 9>"$carga.lock"
livre() {
  flock -x 9
  read -r um resto < /proc/loadavg
  local ocupada=0
  if grep -q $'^gude\t' "$carga"; then ocupada=1; fi
  (( ! ocupada )) && awk -v l="$um" -v etapa="$etapa" 'BEGIN {exit (l > 60 || ((etapa == "ganho" || etapa == "confirmar") && l >= 10))}'
}
until livre; do
  flock -u 9
  timeout 6 sleep 5
done
limpar() {
  flock -x 9
  sed -i "/^gude[[:space:]]${id}[[:space:]]/d" "$carga"
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
printf 'gude\t%s\t%s\t%s\t%s\n' "$id" "$(date -Is)" "F109 $etapa" "$$" >> "$carga"
flock -u 9
echo "$um $resto" >&2
"$@" 9>&-
