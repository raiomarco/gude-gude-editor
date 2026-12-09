#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_TAMANHOS=1280x720 F73_DPRS=1,2 F73_SEM_WORKER=candidata F84_CUSTO=2
for raster in b rtx; do
  if [[ $raster == rtx ]]; then export F73_CPUS=4-11; else export F73_CPUS=20-27; fi
  export F73_REFERENCIA="$pasta/evidencias/extra-$raster-w0-2.jsonl"
  export F73_SCOPE="$R5B_UNIDADE-controle-extra-base-$raster"
  printf 'início controle extra de fbe8957 %s %s\n' "$raster" "$(date -Is)"
  codigo=0
  taskset -c "$F73_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/3d/medir-extra.mjs" prova "$raster" fbe8957 'queda' \
    > "$pasta/evidencias/controle-extra-base-$raster-w0-2.jsonl" || codigo=$?
  printf 'fim controle extra de fbe8957 %s %s saída=%s\n' "$raster" "$(date -Is)" "$codigo"
done
