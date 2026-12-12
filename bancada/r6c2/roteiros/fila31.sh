#!/usr/bin/bash
set -euo pipefail
t=$1
shift
while systemctl --user is-active --quiet gude-r6c2-fila-desvios.service || systemctl --user is-active --quiet gude-r6c2-coordenar.service; do sleep 10; done
for grupo in "$@"; do
  nome="cp31-$grupo"
  arquivo="$t/dados/$nome"
  if [[ -f "$arquivo.err" ]] && rg -q 'Finished with result: success' "$arquivo.err"; then continue; fi
  printf '%s %s\n' "$(date -Is)" "$nome"
  cat /proc/loadavg
  systemd-run --user --unit="gude-r6c2-$nome" --collect --working-directory="$PWD" --wait --pipe \
    bash "$t/carga.sh" "$nome" bash "$t/checkpoint31.sh" "$t" "$grupo" \
    > "$arquivo.jsonl" 2> "$arquivo.err" || { tail -20 "$arquivo.err" >&2; exit 1; }
  printf '%s OK\n' "$nome"
done
