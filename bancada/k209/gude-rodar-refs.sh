#!/bin/bash
set -euo pipefail
ROOT="/home/raiomarco/.t3/worktrees/gude-gude-editor/t3-c97cd139-732d868578b5201c"
BASE="$ROOT/k209-arvores/v300"
DADOS="$ROOT/bancada/k209/dados"
mkdir -p "$DADOS"
LOG="$DADOS/refs.log"
load1=$(cut -d' ' -f1 /proc/loadavg)
echo "load1=$load1 inicio=$(date -Iseconds)" | tee "$LOG"
if awk "BEGIN{exit !($load1 > 60)}"; then
  echo "load1 acima de 60, nao comecar" | tee -a "$LOG"
  exit 2
fi
falhou=0
for r in "$BASE"/bancada/referencia-4c7ba5b*.json; do
  echo "== $(basename "$r")" | tee -a "$LOG"
  if ! systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
    node "$BASE/bancada/conferir.mjs" comparar "$ROOT" "$r" >> "$LOG" 2>&1; then
    falhou=1
  fi
done
echo "fim=$(date -Iseconds) load1=$(cut -d' ' -f1 /proc/loadavg) falhou=$falhou" | tee -a "$LOG"
exit $falhou
