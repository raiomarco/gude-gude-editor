#!/bin/bash
set -euo pipefail
t=$1
mkdir -p "$t/logs"
cd "$t/ref"
printf '%s\n' bancada/referencia-d0b95ec*.json bancada/desvio-d0b95ec.json | xargs -n1 -P5 bash -ec '
  t=$1; ref=$2
  node --no-warnings bancada/conferir.mjs comparar "$t/dez" "$ref" > "$t/logs/$(basename "$ref").log"
  echo "$(date -Is) $ref OK"
' _ "$t"
[[ $(grep -h ^IGUAL "$t"/logs/referencia*.log | wc -l) == 57 ]]
[[ $(grep -h ^IGUAL "$t"/logs/desvio*.log | wc -l) == 2 ]]
