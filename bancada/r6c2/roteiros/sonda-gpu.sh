#!/usr/bin/bash
set -euo pipefail
t=${1:-/tmp/gude-r6c2-prova}
mkdir -p "$t/tmp"
export TMPDIR=$t/tmp R6C_SCOPE=gude-r6c2-gpu-chromium-$$
export R5_LAUNCHER=$t/chromium.sh R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$t/gpu.mjs"
