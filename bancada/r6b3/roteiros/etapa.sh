#!/usr/bin/bash
set -euo pipefail
t=$1
a=$2
nome=$3
shift 3
R="$a/bancada/r6b3/roteiros"
E="$a/bancada/r6b3/evidencias"
status=0
bash "$R/carga.sh" "$nome" "$@" > "$t/$nome.log" 2> "$t/$nome.err" || status=$?
printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$status" >> "$E/etapas.tsv"
cp "$t/$nome.log" "$t/$nome.err" "$E/"
bash "$R/publicar.sh" "$a" "Registra a prova R6b-3 $nome" "$E/etapas.tsv" "$E/$nome.log" "$E/$nome.err"
exit "$status"
