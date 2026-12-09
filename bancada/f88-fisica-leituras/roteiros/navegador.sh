#!/usr/bin/bash
set -euo pipefail
raiz=${F88_TMP:?}
nome=$1
perfil=$2
candidata=$3
filtro=$4
export F79_SCOPE="gude-f88-$nome-$perfil-$$-chromium"
export F79_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F79_BASE=${F79_BASE:-fbe8957} F79_WORKERS=${F79_WORKERS:-0} F79_DPRS=1,2 F79_QUEDAS=0,1
export F79_PARES=${F79_PARES:-8} F79_MS=${F79_MS:-8500}
export F79_TRACE_DIR="$raiz/evidencias"
case "$perfil" in a) export F79_CPUS=4-11 ;; b) export F79_CPUS=20-27 ;; esac
taskset -c "$F79_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$raiz/${F88_MODULOS:-f79}/medir.mjs" janela "$perfil" "$candidata" "$filtro" > "$raiz/evidencias/$nome.jsonl"
