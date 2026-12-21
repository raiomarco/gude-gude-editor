#!/bin/bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
for modo in imagem ganho; do
  test ! -e "$modo.jsonl"
  bash bancada/f137/carga.sh "$modo" node bancada/f137/prova.mjs "$modo" "$modo.jsonl"
  node bancada/f137/resumo.mjs "$modo" "$modo.jsonl"
done
