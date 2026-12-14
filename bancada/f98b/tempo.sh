#!/bin/bash
set -euo pipefail
t=/tmp/gude-f98b-aux/serie
export F73_SCOPE=gude-f98b-tempo-chromium-$$ F73_CPUS=4-11 TMPDIR=$t/tmp
export F98_LAUNCHER=$t/oficial/3d/chromium.sh
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
export VK_ICD_FILENAMES=$VK_DRIVER_FILES
unset LIBGL_ALWAYS_SOFTWARE
mkdir -p "$TMPDIR" dados
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node tempo.mjs >dados/tempo.jsonl
