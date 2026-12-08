#!/usr/bin/bash
set -euo pipefail
raiz=$(cd "$(dirname "$0")" && pwd)
pasta="$raiz/f81"
node "$raiz/preparar-sem-raster.mjs" "$pasta"
export F73_IDS_ABERTURA=base,sem-raster F73_REPRODUCOES_V27=200 F73_CPUS=4-11
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
unset F73_REFERENCIA
for caso in '1280x720 1' '911x697 2'; do
  read -r F73_TAMANHOS F73_DPRS <<< "$caso"
  export F73_TAMANHOS F73_DPRS
  export F73_SCOPE="$R5B_UNIDADE-$F73_TAMANHOS-chromium"
  taskset -c 4-11 xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$pasta/3d/medir-sem-raster.mjs" abertura rtx 51c7a4b "^tudo-caro-normal-$F73_DPRS$" \
    > "$pasta/evidencias/sonda-sem-raster-$F73_TAMANHOS.jsonl"
done
