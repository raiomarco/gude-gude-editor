#!/bin/bash
set -eu
for ref in bancada/referencia-d0b95ec*.json; do
  node bancada/conferir.mjs comparar "$1" "$ref"
done
