#!/usr/bin/env bash
# uso: f116-fisica.sh <worktree> <saida>
set -u
cd /tmp/f116-ref
r=0
for ref in bancada/referencia-d0b95ec*.json; do
  taskset -c "${CPU:-2}" node bancada/conferir.mjs comparar "$1" "$ref" | tail -3 || r=1
done
echo "FIM fisica $1 r=$r"
