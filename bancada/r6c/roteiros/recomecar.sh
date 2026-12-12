#!/usr/bin/bash
set -euo pipefail
t=$1
mkdir -p "$t/dados/recomecar"
for modo in principal worker; do
  printf '%s %s\n' portal-bumper-v295 "$modo"
  jq -r '.id' "$t/dados/catalogo.log" | awk -v modo="$modo" '{print $0, modo}'
done | xargs -P 8 -n 2 --process-slot-var=R6C_CPU bash -c '
  set -euo pipefail
  arquivo="$1/dados/recomecar/$2-$3.jsonl"
  if ! taskset -c "$((16 + R6C_CPU))" node --no-warnings "$1/recomecar-f93.mjs" "$1/candidata" "$2" "$3" > "$arquivo" 2> "$arquivo.err"; then
    cat "$arquivo.err" >&2
    exit 255
  fi
  cat "$arquivo"
' recomecar "$t"
jq -es 'length == 138 and all(.[]; .repeticoes == 20 and .passos == 300)' "$t"/dados/recomecar/*.jsonl
