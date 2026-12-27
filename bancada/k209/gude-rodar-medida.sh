#!/bin/bash
set -euo pipefail
ROOT="/home/raiomarco/.t3/worktrees/gude-gude-editor/t3-c97cd139-732d868578b5201c"
SAIDA="$ROOT/bancada/k209/dados/medida-lados.jsonl"
LOG="$ROOT/bancada/k209/dados/medida-lados.log"
mkdir -p "$ROOT/bancada/k209/dados"
: > "$SAIDA"
load1=$(cut -d' ' -f1 /proc/loadavg)
echo "load1=$load1 inicio=$(date -Iseconds)" | tee "$LOG"
if awk "BEGIN{exit !($load1 > 60)}"; then
  echo "load1 acima de 60, nao comecar" | tee -a "$LOG"
  exit 2
fi
cd "$ROOT"
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
  node --expose-gc bancada/k209/gude-medir-lados.mjs "$SAIDA" \
  >> "$LOG" 2>&1
echo "fim=$(date -Iseconds) load1=$(cut -d' ' -f1 /proc/loadavg)" | tee -a "$LOG"
