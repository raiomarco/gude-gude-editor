#!/usr/bin/bash
set -euo pipefail
cd /tmp/gude-f91-provas
export F91_CHROMIUM="${F91_CHROMIUM:-/usr/bin/chromium}"
export GDK_BACKEND=x11 GTK_USE_PORTAL=0 GSETTINGS_BACKEND=memory
export LIBGL_ALWAYS_SOFTWARE=1 GALLIUM_DRIVER=llvmpipe __GLX_VENDOR_LIBRARY_NAME=mesa
export VK_ICD_FILENAMES=/usr/lib/chromium/vk_swiftshader_icd.json VK_DRIVER_FILES=/usr/lib/chromium/vk_swiftshader_icd.json
export F91_PARES="${F91_PARES:-3}"
export TMPDIR=/tmp/gude-f91-provas
modo=$1
shift
if [[ ${F91_RETOMAR:-0} == 1 ]]; then
  exec >> "logs/$modo.jsonl" 2> "logs/$modo-retomada.err"
else
  exec > "logs/$modo.jsonl" 2> "logs/$modo.err"
fi
glx="-extension GLX"
if [[ ${F91_XVFB_GLX:-0} == 1 ]]; then glx=""; fi
bwrap --bind / / --dev /dev --dev-bind /dev/shm /dev/shm -- xvfb-run -a -s "-screen 0 2800x1800x24 -nolisten tcp $glx -extension DRI3 -extension DRI2 ${F91_XVFB_EXTRA:-}" \
  taskset -c 28 node scripts/browser.mjs "$modo" "$@"
