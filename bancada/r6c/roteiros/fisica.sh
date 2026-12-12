#!/usr/bin/bash
set -euo pipefail
t=$1
bancada="$t/bancada295/bancada"
for sufixo in -v295 '' -extra -estresse -queda -botao-e-porta; do
  printf '\n%s %s\n' "$(date -Is)" "referencia-b340a53$sufixo.json"
  if [[ ${2:-principal} == worker ]]; then
    taskset -c 18 node --no-warnings "$t/fisica-worker.mjs" "$t" "$bancada/referencia-b340a53$sufixo.json"
  else
    taskset -c 18 node --no-warnings "$bancada/conferir.mjs" comparar "$t/candidata" "$bancada/referencia-b340a53$sufixo.json"
  fi
done
