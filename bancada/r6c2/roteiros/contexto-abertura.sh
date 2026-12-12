#!/usr/bin/bash
set -euo pipefail
t=$1
while systemctl --user is-active --quiet gude-r6c2-fila-desvios.service ||
      systemctl --user is-active --quiet gude-r6c2-fila31.service ||
      systemctl --user is-active --quiet gude-r6c2-coordenar.service; do sleep 10; done
if grep -q '"atingiu":true' "$t/dados"/diag-abertura-base-*.jsonl; then exit 0; fi
nome=diag-abertura-contexto
arquivo="$t/dados/$nome"
cat /proc/loadavg
systemd-run --user --unit="gude-r6c2-$nome" --collect --working-directory="$PWD" --wait --pipe \
  bash "$t/carga.sh" "$nome" bash -c '
  t=$1
  printf "%s\n" 5299be8 > "$t/candidata.sha"
  export R6C2_ISOLAR=1 DIAG_HIST="$t/dados/abertura.json" DIAG_GRUPO=contexto
  export R6C2_TOMADAS=300 R6C2_LOTE=1 R6C2_LADOS=v27,candidata R6C_TAMANHOS=1920x1080
  bash "$t/contexto.sh" "$t" f73 a 0 2 2 "^cima4-queda-2$"
  ' bash "$t" > "$arquivo.jsonl" 2> "$arquivo.err"
