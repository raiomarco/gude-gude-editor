#!/usr/bin/bash
set -euo pipefail
raiz=$1
alvo=$2
R=$(cd "$(dirname "$0")" && pwd)
pasta="$raiz/bancada295/bancada"
for sufixo in '' -extra -estresse -queda -botao-e-porta -v295; do
  referencia="$pasta/referencia-b340a53$sufixo.json"
  printf '%s %s %s\n' "$(date -Is)" "$alvo" "${referencia##*/}"
  if [[ $alvo = worker ]]; then
    taskset -c 18 node --no-warnings "$R/fisica-worker.mjs" "$raiz" "$referencia"
  else
    taskset -c 18 node --no-warnings "$pasta/conferir.mjs" comparar "$raiz/$alvo" "$referencia"
  fi
done
