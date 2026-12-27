#!/bin/bash
set -euo pipefail
ROOT="/home/raiomarco/.t3/worktrees/gude-gude-editor/t3-c97cd139-732d868578b5201c"
DADOS="$ROOT/bancada/k209/dados"
mkdir -p "$DADOS"
load1=$(cut -d' ' -f1 /proc/loadavg)
echo "load1=$load1 inicio=$(date -Iseconds)" | tee "$DADOS/tempo.log"
if awk "BEGIN{exit !($load1 > 60)}"; then
  echo "load1 acima de 60, nao comecar" | tee -a "$DADOS/tempo.log"
  exit 2
fi
cd "$ROOT"
: > "$DADOS/tempo-node.jsonl"
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
  node --expose-gc bancada/k209/gude-tempo-node.mjs k209-arvores/juncao . "$DADOS/tempo-node.jsonl" "tudo-caro,cima4,cima1" k209-arvores/v300/bancada \
  | tee -a "$DADOS/tempo.log"
export PLAYWRIGHT_CORE="/home/raiomarco/.bun/install/cache/playwright-core/1.65.1@@@1/index.mjs"
export CHROMIUM="/usr/bin/google-chrome-stable"
export VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json
: > "$DADOS/tempo-chrome.jsonl"
systemd-run --user --slice=app-carga.slice --scope -q nice -n 15 \
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  node bancada/k209/gude-tempo-chrome.mjs k209-arvores/juncao . "$DADOS/tempo-chrome.jsonl" "tudo-caro,cima4,cima1" k209-arvores/v300/bancada \
  | tee -a "$DADOS/tempo.log"
echo "fim=$(date -Iseconds) load1=$(cut -d' ' -f1 /proc/loadavg)" | tee -a "$DADOS/tempo.log"
