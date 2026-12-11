#!/usr/bin/bash
set -euo pipefail
raiz=$1
alvo=$2
pasta="$raiz/bancada295/bancada"
for sufixo in '' -extra -estresse -queda -botao-e-porta -v295; do
  printf '%s %s %s\n' "$(date -Is)" "$alvo" "referencia-b340a53$sufixo"
  taskset -c 18 node --no-warnings "$pasta/conferir.mjs" comparar "$raiz/$alvo" "$pasta/referencia-b340a53$sufixo.json"
done
