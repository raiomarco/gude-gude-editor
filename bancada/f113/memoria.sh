#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t"
git -C aud show 2e87137:bancada/editor-otimizado/pagina.mjs > preparar-pistas.mjs
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json TMPDIR="$t/visual/tmp"
for worker in 1 0; do
  for lado in antes opt; do
    while ! awk '{exit ($1>=10)}' /proc/loadavg; do sleep 10; done
    export GUDE_UNIDADE="gude-f113-memoria-$lado-$worker-$$"
    xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node aud/bancada/f113/memoria.mjs "$lado" "$worker" > "e/memoria-$lado-$worker.jsonl"
  done
done
