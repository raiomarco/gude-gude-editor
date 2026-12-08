#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
nome=$1
shift
awk 'NR == 1 { print "load1=" $1; exit ($1 > 60) }' /proc/loadavg
while read -r pid; do
  if kill -0 "$pid" 2>/dev/null; then
    printf 'Outra unidade GUDE viva (%s).\n' "$pid" >&2
    exit 62
  fi
done < <(awk -F '\t' '$1=="gude" && $5~/^[0-9]+$/ {print $5}' "$HOME/liderancas/carga.tsv")
systemd-run --user --unit="gude-f82-$nome" --collect --working-directory="$PWD" \
  --property="RuntimeMaxSec=${F82_MAX_SEC:-1800}" --property="StandardOutput=append:$pasta/$nome.log" \
  "$pasta/f81/unidade-f82.sh" "$nome" cmd "$@"
