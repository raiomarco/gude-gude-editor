#!/usr/bin/bash
set -euo pipefail
d=${1:?Pasta provisória em /tmp/gude-f92}
modo=${2:?pixels ou ganho}
roteiros="$(cd "$(dirname "$0")" && pwd)"
export TMPDIR="$d" F92_SCOPE="gude-f92-shell-$modo-$$"
export F92_CHROMIUM="${F92_CHROMIUM:-$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell}"
taskset -c 28 node "$roteiros/editor.mjs" "$modo" "$d" > "$d/f92/evidencias/editor-$modo.jsonl"
