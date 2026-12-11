#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
cd "$p"
candidata=$1
mkdir -p "$p/log/recomecar"
for modo in principal worker; do
  for pista in $(sed -n 's/^{"id":"\([^"]*\)".*/\1/p' "$p/catalogo.log"); do
    printf '%s %s %s\n' "$candidata" "$pista" "$modo"
  done
done | xargs -P 8 -n 3 --process-slot-var=F93_CPU bash -c '
  set -euo pipefail
  if ! taskset -c "$((12 + F93_CPU))" node recomecar-f93.mjs "$1" "$2" "$3" > "log/recomecar/$2-$3.jsonl"; then
    exit 255
  fi
' recomecar
cat log/recomecar/*.jsonl > log/recomecar.jsonl
jq -es 'length == 132 and all(.[]; .repeticoes == 20 and .passos == 300)' log/recomecar.jsonl
