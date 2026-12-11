#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
cd "$p"
node check-node/scripts/pistas.mjs > log/checkpoints-catalogo.jsonl
node check-node/scripts/preparar-worker.mjs
bash check-node/scripts/rodar-checkpoints.sh
cp check-node/logs/checkpoints.jsonl log/
jq -es 'length == 56 and all(.[]; .passos == 300 and .quantas == 30)' log/checkpoints.jsonl
