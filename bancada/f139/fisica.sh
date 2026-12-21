#!/bin/bash
set -eu
repo=${1:-/tmp/gude-f139-impl}
cd "$(git rev-parse --show-toplevel)"
for ref in bancada/referencia-d0b95ec*.json; do
  node bancada/conferir.mjs comparar "$repo" "$ref"
done
