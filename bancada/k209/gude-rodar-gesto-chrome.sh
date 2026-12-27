#!/bin/bash
set -euo pipefail
ROOT="/home/raiomarco/.t3/worktrees/gude-gude-editor/t3-c97cd139-732d868578b5201c"
MOTOR="${1:-placa}"
SAIDA="$ROOT/bancada/k209/dados/medida-gesto-chrome-${MOTOR}.jsonl"
LOG="$ROOT/bancada/k209/dados/medida-gesto-chrome-${MOTOR}.log"
mkdir -p "$ROOT/bancada/k209/dados"
: > "$SAIDA"
load1=$(cut -d' ' -f1 /proc/loadavg)
echo "load1=$load1 inicio=$(date -Iseconds) motor=$MOTOR" | tee "$LOG"
if awk "BEGIN{exit !($load1 > 60)}"; then
  echo "load1 acima de 60, nao comecar" | tee -a "$LOG"
  exit 2
fi
cd "$ROOT"
export PLAYWRIGHT_CORE="/home/raiomarco/.bun/install/cache/playwright-core/1.65.1@@@1/index.mjs"
export CHROMIUM="/usr/bin/google-chrome-stable"
export VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json
if [ "$MOTOR" = "placa" ]; then
  systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
    xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    node bancada/k209/gude-medir-gesto-chrome.mjs "$SAIDA" "tudo-caro,cima4,cima1" "$MOTOR" \
    >> "$LOG" 2>&1
else
  systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
    node bancada/k209/gude-medir-gesto-chrome.mjs "$SAIDA" "tudo-caro,cima4,cima1" "$MOTOR" \
    >> "$LOG" 2>&1
fi
echo "fim=$(date -Iseconds) load1=$(cut -d' ' -f1 /proc/loadavg)" | tee -a "$LOG"
