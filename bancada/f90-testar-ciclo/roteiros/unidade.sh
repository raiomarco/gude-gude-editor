#!/usr/bin/bash
set -euo pipefail
nome=${1:?}
shift
carga="$HOME/liderancas/carga.tsv"
id="gude-f90-$nome-$$"
read -r load1 _ < <(cat /proc/loadavg | tee /dev/stderr)
if ! awk -v carga="$load1" 'BEGIN { exit !(carga <= 60) }'; then
  exit 75
fi
{
  flock -x 9
  if rg -q '^gude\t' "$carga"; then
    rg '^gude\t' "$carga" >&2
    exit 75
  fi
  trap 'flock -x "$carga.lock" sed -i "/^gude\t$id\t/d" "$carga"' EXIT
  printf 'gude\t%s\t%s\tF90 %s\t%s\n' "$id" "$(date -Is)" "$nome" "$$" >> "$carga"
} 9>"$carga.lock"
trap 'exit 143' TERM
trap 'exit 130' INT
export TMPDIR=/tmp/gude-f90-prova/tmp
mkdir -p "$TMPDIR"
"$@"
