#!/usr/bin/bash
set -euo pipefail
cd "${F87_TMP:?Defina a pasta temporária da F87}"
tempo=$1
pares=$2
shift 2
for ((par=1; par<=pares; par++)); do
  for pista in cima4 tudo-caro; do
    taskset -c 18 node node-pares.mjs "$pista" "$tempo" "$par" base "$@" aa
  done
done
