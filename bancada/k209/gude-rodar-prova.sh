#!/bin/bash
set -euo pipefail
ROOT="/home/raiomarco/.t3/worktrees/gude-gude-editor/t3-c97cd139-732d868578b5201c"
DADOS="$ROOT/bancada/k209/dados"
mkdir -p "$DADOS"
load1=$(cut -d' ' -f1 /proc/loadavg)
echo "load1=$load1 inicio=$(date -Iseconds)" | tee "$DADOS/prova.log"
if awk "BEGIN{exit !($load1 > 60)}"; then
  echo "load1 acima de 60, nao comecar" | tee -a "$DADOS/prova.log"
  exit 2
fi
cd "$ROOT"
: > "$DADOS/prova-montagem.jsonl"
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
  node bancada/k209/gude-provar-montagem.mjs k209-arvores/v300 . "$DADOS/prova-montagem.jsonl" 2409 \
  | tee -a "$DADOS/prova.log"
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
  node bancada/k209/gude-plantar-erros.mjs \
  | tee -a "$DADOS/prova.log"
echo "fim=$(date -Iseconds) load1=$(cut -d' ' -f1 /proc/loadavg)" | tee -a "$DADOS/prova.log"
