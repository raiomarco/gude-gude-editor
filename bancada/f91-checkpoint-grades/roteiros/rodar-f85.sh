#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f91-provas
export TMPDIR="$pasta"
export F73_CHROMIUM="${F73_CHROMIUM:-/usr/bin/chromium}"
export GDK_BACKEND=x11 GTK_USE_PORTAL=0 GSETTINGS_BACKEND=memory
export LIBGL_ALWAYS_SOFTWARE=1 GALLIUM_DRIVER=llvmpipe __GLX_VENDOR_LIBRARY_NAME=mesa
export VK_ICD_FILENAMES=/usr/lib/chromium/vk_swiftshader_icd.json VK_DRIVER_FILES=/usr/lib/chromium/vk_swiftshader_icd.json
export F73_TAMANHOS=1280x720 F73_DPRS=1,2 F73_CPUS=20-27
for comparacao in ab cd; do
  for custo in 2 9; do
    for worker in 0 1; do
      if [[ $comparacao == ab && $worker == 1 ]]; then continue; fi
      if [[ $comparacao == ab ]]; then
        export F91_BASE=a174470
        candidata=v29/checkpoint-grades
      else
        export F91_BASE=fbe8957
        candidata=fix/otimizado-checkpoint-grades
      fi
      export F84_CUSTO="$custo" F91_WORKER="$worker" F73_SCOPE="gude-f91-f85-$comparacao-$custo-$worker-$$"
      bwrap --bind / / --dev /dev --dev-bind /dev/shm /dev/shm -- xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp -extension GLX -extension DRI3 -extension DRI2' taskset -c 28 \
        node "$pasta/f85-exec/prova/f81/3d/medir-f85.mjs" prova b "$candidata" queda \
        > "$pasta/logs/f85-$comparacao-$custo-$worker.jsonl" 2> "$pasta/logs/f85-$comparacao-$custo-$worker.err"
    done
  done
done
