#!/usr/bin/bash
set -euo pipefail
etapa=$1
shift
carga="$HOME/liderancas/carga.tsv"
export GUDE_UNIDADE="gude-f93-$etapa-$$"
export TMPDIR=/tmp/gude-f93-provas/tmp
mkdir -p "$TMPDIR"
remover_linha() {
  flock -x "$carga.lock" bash -c 'awk -F "\t" -v id="$1" '\''$2 != id {print}'\'' "$2" > "$3" && cat "$3" > "$2"' bash "$GUDE_UNIDADE" "$carga" "/tmp/gude-f93-provas/carga-$$.staged"
}
cat /proc/loadavg
{
  flock -x 9
  awk '{exit !($1 <= 60)}' /proc/loadavg
  if rg -q '^gude\t' "$carga"; then rg '^gude\t' "$carga"; exit 75; fi
  trap remover_linha EXIT
  printf 'gude\t%s\t%s\t%s\t%s\n' "$GUDE_UNIDADE" "$(date -Is)" "$etapa" "$$" >> "$carga"
} 9>"$carga.lock"
"$@"
