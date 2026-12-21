#!/bin/bash
set -eu
for produto in "$@"; do
  for ref in bancada/referencia-d0b95ec*.json; do
    echo "$produto $ref"
    bash bancada/f140/carga.sh fisica node bancada/conferir.mjs comparar "$produto" "$ref"
  done
done
