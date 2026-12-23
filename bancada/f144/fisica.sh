#!/bin/bash
# os 57 casos da v2.97, um processo por referência, 4 por vez
set -eu
ls bancada/referencia-d0b95ec*.json | xargs -P4 -I{} sh -c 'node bancada/conferir.mjs comparar "$1" "$2" > "bancada/f144/dados/fisica-$(basename "$2" .json).txt" 2>&1; echo "$2 saida=$?"' _ "$1" {}
