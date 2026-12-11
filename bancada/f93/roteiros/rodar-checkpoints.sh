#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
node "$p/checkpoints/scripts/pistas.mjs" > "$p/log/checkpoints-catalogo.jsonl"
bash "$p/rodar-imagem.sh" checkpoints "$1"
