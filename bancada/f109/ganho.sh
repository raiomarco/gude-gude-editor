#!/usr/bin/bash
set -euo pipefail
t=$1
if [[ ! -f dados/micro.jsonl ]]; then
  taskset -c 8 node micro.mjs "$t" medir > "$t/micro.raw"
  cp "$t/micro.raw" dados/micro.jsonl
fi
export TMPDIR="$t/tmp" R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
for perfil in a b; do
  awk '{exit $1>=10}' /proc/loadavg
  export R6C_SCOPE="gude-f109-quadro-$perfil-$$"
  if [[ $perfil == a ]]; then
    export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
    unset LIBGL_ALWAYS_SOFTWARE
  else
    export VK_DRIVER_FILES="${R5_CHROMIUM%/*}/vk_swiftshader_icd.json" LIBGL_ALWAYS_SOFTWARE=1
  fi
  export VK_ICD_FILENAMES=$VK_DRIVER_FILES
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node janela.mjs "$t" "$perfil" >>dados/janela-$perfil.jsonl
done
date -Is > dados/medido
