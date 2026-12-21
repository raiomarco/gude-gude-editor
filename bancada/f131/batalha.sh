#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
mkdir -p "$a/dados/batalha" "$t/vetor"
git -C "$a/../.." archive e55561d4 | tar -xC "$t/vetor"
for v in base vetor treze "${@:3}"; do
  for ref in controle-vetor-proprio desvio-d0b95ec; do
    rc=0
    log="$a/dados/batalha/$v-$ref.log"
    node --no-warnings bancada/conferir.mjs comparar "$t/$v" bancada/$ref.json > "$log" || rc=$?
    if [[ $v == base && $ref == controle* || $v != base && $ref == desvio* ]]; then
      [[ $rc == 1 && $(grep -c ^DIFERENTE "$log") == 2 ]]
    else
      [[ $rc == 0 && $(grep -c ^IGUAL "$log") == 2 ]]
    fi
    if [[ $v != base ]]; then diff -u "$a/dados/batalha/vetor-$ref.log" "$log"; fi
  done
done
