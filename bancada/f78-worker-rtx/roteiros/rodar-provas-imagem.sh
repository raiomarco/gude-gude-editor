#!/usr/bin/bash
set -euo pipefail
perfil=${1:?Informe rtx ou b}
sha=${2:?Informe o SHA}
pasta=$(cd "$(dirname "$0")" && pwd)
export R5_TMP="$pasta"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CHROMIUM="$R5_CHROMIUM"

if [[ $perfil == rtx ]]; then
  export R5_CPUS=4-11
  perfil_r5=rtx
else
  export R5_CPUS=20-27
  perfil_r5=software
fi
export F73_CPUS="$R5_CPUS"

export F73_REFERENCIA="$pasta/ref-$perfil.jsonl"
export F73_PROVA_PISO_OCUPADO=1
export F73_TAMANHOS=1280x720,320x239,585x464,911x697,1920x1080
export F73_DPRS=1,2
export R5B_CONCORRENCIA=2

export R5_SCOPE="$R5B_UNIDADE-f73-chromium"
export F73_SCOPE="$R5_SCOPE"
taskset -c "$R5_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  taskset -c 28 node "$pasta/3d/medir-paralelo.mjs" prova "$perfil" "$sha" \
  > "$pasta/f73-prova-$perfil.jsonl"

export R5B_REF="$sha"
for dpr in 1 2; do
  export R5_SCOPE="$R5B_UNIDADE-r5-$dpr-chromium"
  export F73_SCOPE="$R5_SCOPE"
  taskset -c "$R5_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/bancada/rodada-v2.9/pixels.mjs" "$perfil_r5" "$dpr" 'portas|abertura|f52' \
    > "$pasta/r5-prova-$perfil-$dpr.jsonl"
done
