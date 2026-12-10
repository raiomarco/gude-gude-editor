#!/usr/bin/bash
set -euo pipefail
cd /tmp/gude-f91-provas
export F91_CHROMIUM="${F91_CHROMIUM:-/usr/bin/chromium}" TMPDIR=/tmp/gude-f91-provas
export GDK_BACKEND=x11 GTK_USE_PORTAL=0 GSETTINGS_BACKEND=memory
export LIBGL_ALWAYS_SOFTWARE=1 GALLIUM_DRIVER=llvmpipe __GLX_VENDOR_LIBRARY_NAME=mesa
export VK_ICD_FILENAMES=/usr/lib/chromium/vk_swiftshader_icd.json VK_DRIVER_FILES=/usr/lib/chromium/vk_swiftshader_icd.json
bwrap --bind / / --dev /dev --dev-bind /dev/shm /dev/shm -- xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp -extension GLX -extension DRI3 -extension DRI2' \
  taskset -c 28 node scripts/diagnostico-browser.mjs > logs/diagnostico-browser.log 2>&1
