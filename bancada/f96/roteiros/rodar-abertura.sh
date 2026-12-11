#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
etapa=$1
for raster in rtx software; do
  if [[ $raster == rtx ]]; then
    export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
    unset LIBGL_ALWAYS_SOFTWARE
  else
    export VK_DRIVER_FILES="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/vk_swiftshader_icd.json"
    export LIBGL_ALWAYS_SOFTWARE=1
  fi
  export F92_SCOPE="$GUDE_UNIDADE-$raster" VK_ICD_FILENAMES="$VK_DRIVER_FILES"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 20-27 node "$p/abertura.mjs" "$raster" "$etapa" "${2:-9}" > "$p/log/abertura-$etapa-$raster.jsonl"
done
