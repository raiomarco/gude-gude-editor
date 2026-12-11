#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f94-provas
/usr/bin/bash "$p/rodar-browser.sh" cortes integrada
node "$p/checkpoints/scripts/pistas.mjs" > "$p/log/checkpoints-visual-catalogo.jsonl"
/usr/bin/bash "$p/rodar-browser.sh" checkpoints
