#!/bin/bash
set -eu
repo=${1:?informe o worktree da candidata}
for ref in bancada/referencia-d0b95ec*.json; do
  node bancada/conferir.mjs comparar "$repo" "$ref"
done
