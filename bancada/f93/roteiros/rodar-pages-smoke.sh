#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json
export GUDE_JANELA=1 CHROMIUM_GPU=vulkan CHROMIUM="$p/chromium.sh"
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$p/pages-smoke-local.mjs" "$p/pages"
