#!/usr/bin/bash
set -euo pipefail
raiz=${F86_TMP:?Defina a pasta temporária da F86}
alvo=$1
modo=$2
conferidor="$raiz/bancada-base/bancada/conferir.mjs"
roteiro=("$conferidor")
if [[ $modo == worker ]]; then roteiro=("$raiz/conferir-worker.mjs" "$conferidor"); fi
for sufixo in '' -extra -estresse -queda -botao-e-porta; do
  taskset -c 18 node "${roteiro[@]}" comparar "$alvo" "$raiz/bancada-base/bancada/referencia-a174470$sufixo.json"
done
