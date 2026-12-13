#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t/aud"
shift
for nome in "$@"; do
  rc=0
  case $nome in
    fisica-*) cmd=(bash "$t/roteiros/fisica.sh" "$t" "${nome#fisica-}");;
    *) cmd=(bash "$t/roteiros/prova.sh" "$t" "$nome");;
  esac
  bash "$t/roteiros/carga.sh" "$nome" "${cmd[@]}" > "$t/evidencias/$nome.log" 2> "$t/evidencias/$nome.err" || rc=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" >> "$t/evidencias/etapas.tsv"
  if (( rc )); then exit "$rc"; fi
done
