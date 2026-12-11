#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
export GUDE_UNIDADE=gude-f94-$etapa-$$
export TMPDIR=/tmp/gude-f94-provas/tmp
mkdir -p "$TMPDIR"
cat /proc/loadavg
fila="$HOME/liderancas/carga.tsv"
exec 9>>"$fila.lock"
flock -x 9
awk '$1 > 60 {exit 1}' /proc/loadavg
if awk '$1 == "gude" {found=1} END {exit !found}' "$fila"; then
  echo "Fila GUDE ocupada"
  exit 75
fi
printf 'gude\t%s\t%s\tGUDE F94 %s\t%s\n' "$GUDE_UNIDADE" "$(date --iso-8601=seconds)" "$etapa" "$$" >> "$fila"
limpar() {
  flock -x 9
  sed -i "/^gude\t${GUDE_UNIDADE}\t/d" "$fila"
  flock -u 9
}
trap limpar EXIT
trap 'exit 143' TERM
trap 'exit 130' INT
flock -u 9
"$@" 9>&-
