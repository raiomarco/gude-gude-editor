#!/usr/bin/bash
set -euo pipefail
t=$1
export TMPDIR="$t/tmp" R6C_SCOPE="gude-f98c-$3-chromium-$$"
mkdir -p "$TMPDIR"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
case "$2" in
  a) export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json; unset LIBGL_ALWAYS_SOFTWARE ;;
  b) export VK_DRIVER_FILES="${R5_CHROMIUM%/*}/vk_swiftshader_icd.json" LIBGL_ALWAYS_SOFTWARE=1 ;;
  *) exit 64 ;;
esac
export VK_ICD_FILENAMES=$VK_DRIVER_FILES
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node navegador.mjs "$@"
