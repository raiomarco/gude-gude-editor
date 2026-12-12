#!/usr/bin/bash
set -euo pipefail
t=$1
shift
r=$(realpath bancada/r6c3/roteiros)
for grupo in "$@"; do
  if grep -qs '"atingiu":true' "$t"/dados/{inteira,meia,dobro,canvas,timeout}.jsonl; then break; fi
  arquivo=$t/dados/$grupo
  [[ ! -e $arquivo.jsonl ]]
  cat /proc/loadavg
  printf '%s %s\n' "$(date -Is)" "$grupo"
  systemd-run --user --collect --unit="gude-r6c3-$grupo" --working-directory="$PWD" --wait --pipe \
    bash "$t/carga.sh" "$grupo" bash "$r/rodada.sh" "$t" "$grupo" \
    > "$arquivo.jsonl" 2> "$arquivo.log" || { tail -30 "$arquivo.log" >&2; exit 1; }
  echo "$grupo OK"
done
