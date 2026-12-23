#!/usr/bin/bash
set -euo pipefail
cd "$1"
[[ $(git branch --show-current) == aud/f121 ]]
[[ $(git rev-parse --show-prefix) == bancada/f121/ ]]
git add -- "dados/imagem/$2.jsonl.gz"
git commit -qm "F121 · Registra $2" -- "dados/imagem/$2.jsonl.gz"
