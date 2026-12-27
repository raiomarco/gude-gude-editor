#!/bin/bash
set -eu
b=.gude-a203/prova/bancada
d=bancada/a203/dados
node "$b/v300/provar-fisica.mjs" .gude-a203/pura .gude-a203/checkpoint --controles > "$d/fisica.txt"
for r in "$b"/referencia-4c7ba5b*.json; do
  echo "${r##*/}"
  node "$b/conferir.mjs" comparar .gude-a203/checkpoint "$r"
done > "$d/referencias.txt"
test "$(grep -c '^IGUAL' "$d/referencias.txt")" = 64
