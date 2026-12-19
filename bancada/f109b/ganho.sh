#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
export TMPDIR="$t/visual/tmp" R5_TMP="$t/visual/tmp" R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
if [[ -x "$t/chrome-linux64/chrome" ]]; then export R5_CHROMIUM="$t/chrome-linux64/chrome"; fi
cd "$a"
for perfil in rtx software; do
  if [[ -f "$t/$perfil.ok" ]]; then continue; fi
  awk '{exit $1>=10}' /proc/loadavg || exit 3
  export R5_SCOPE="gude-f109b-quadro-$perfil-$$"
  if [[ $perfil == rtx ]]; then export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json; else unset VK_DRIVER_FILES; fi
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node ganho.mjs "$t" "$perfil"
  touch "$t/$perfil.ok"
done
