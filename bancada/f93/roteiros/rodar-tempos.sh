#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
tipo=$1
shift
for perfil in a b; do
  if [[ $perfil == a ]]; then
    export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
    unset LIBGL_ALWAYS_SOFTWARE
  else
    export VK_DRIVER_FILES="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/vk_swiftshader_icd.json" LIBGL_ALWAYS_SOFTWARE=1
  fi
  export VK_ICD_FILENAMES="$VK_DRIVER_FILES"
  export GUDE_UNIDADE="gude-f93-$tipo-$perfil-$$"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$p/tempos.mjs" "$tipo" "$perfil" "$@" > "$p/$tipo-$perfil.jsonl" 2> "$p/$tipo-$perfil.err"
done
