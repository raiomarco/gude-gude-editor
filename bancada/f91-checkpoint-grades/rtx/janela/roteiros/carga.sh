#!/bin/bash
set -euo pipefail
carga=~/liderancas/carga.tsv
nome="gude-rtx4-$1-$$"
desc="$2"
shift 2
tirar_linha() {
  flock -x "$carga.lock" awk -i inplace -F '\t' -v nome="$nome" '$2 != nome' "$carga"
}
{
  flock -x 9
  cat /proc/loadavg
  awk '{exit !($1 <= 60)}' /proc/loadavg || exit 69
  if rg -q '^gude\t' "$carga"; then
    rg '^gude\t' "$carga"
    exit 69
  fi
  trap tirar_linha EXIT
  trap 'exit 143' TERM
  trap 'exit 130' INT
  printf 'gude\t%s\t%s\t%s\t%s\n' "$nome" "$(date -Is)" "$desc" "$$" >> "$carga"
} 9>"$carga.lock"
"$@"
