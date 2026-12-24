#!/bin/bash
export PATH=/opt/homebrew/bin:$PATH
cd "$(dirname "$0")" || exit 1
while true; do
  node lote.mjs
  resultado=$?
  echo "$(date -u) saída $resultado"
  [[ $resultado == 4 ]] || exit "$resultado"
done
