#!/usr/bin/bash
set -euo pipefail
raiz=${F86_TMP:?Defina a pasta temporária da F86}
modo=$1
perfil=$2
shift 2
export F79_SCOPE="gude-f86-$modo-$perfil-$$-chromium"
export F79_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F79_BASE=fbe8957 F79_WORKERS=0,1 F79_DPRS=${F79_DPRS:-1} F79_QUEDAS=${F79_QUEDAS:-0}
export F79_TRACE_DIR="$raiz"
case "$perfil" in
  a) export F79_CPUS=4-11 ;;
  b) export F79_CPUS=20-27 ;;
esac
taskset -c "$F79_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$raiz/f79/medir.mjs" "$modo" "$perfil" "$@" | tee "$raiz/$modo-$perfil.jsonl"
