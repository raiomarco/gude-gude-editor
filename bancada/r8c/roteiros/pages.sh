set -euo pipefail
t=$1
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core"
export CHROMIUM="$t/r/chromium.sh" GUDE_UNIDADE="gude-r8c-pages-$$" GUDE_JANELA=1 CHROMIUM_GPU=vulkan
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json TMPDIR="$t/visual/tmp"
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$t/bancada/r6c/roteiros/pages-smoke-local.mjs" "$t/prova-pages/site/gude-gude-editor"
