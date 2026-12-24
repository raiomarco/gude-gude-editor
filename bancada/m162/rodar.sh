#!/bin/bash
# M162: repete blocos de até 3 min até o lote terminar, dar erro, achar tela cheia ou passar da hora. uso: bash bancada/m162/rodar.sh <hora limite ISO> [opções do lote]
cd "$(dirname "$0")/../.." || exit 2
export PATH=/opt/homebrew/bin:$PATH
export PLAYWRIGHT_CORE="$HOME/.npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs"
export CHROMIUM="$HOME/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell"
export ARGS_DO_CHROME="--use-gl=angle --use-angle=metal --enable-gpu-benchmarking" TMPDIR=/tmp/m162-tmp
mkdir -p "$TMPDIR"
ate=$1; shift
while :; do
  node bancada/m162/lote.mjs --ate "$ate" "$@"; s=$?
  if [ $s -ne 4 ] && [ $s -ne 3 ]; then echo "fim: saída $s"; exit $s; fi
  if [ "$(date +%s)" -ge "$(date -j -f %Y-%m-%dT%H:%M:%S%z "$(echo "$ate" | sed 's/:\([0-9][0-9]\)$/\1/')" +%s)" ]; then echo "fim: passou da hora"; exit 4; fi
done
