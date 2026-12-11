#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
tratamento=$1
worker=$2
nome=$3
export F96B_REPETICOES=${4:-300} F96B_LOTE=${5:-2}
export F96B_PERTURBACAO="$tratamento" F93_WORKER="$worker" F96B_ATRASO=0 F73_CPUS=4-11
case "$tratamento" in
  rede40) F96B_ATRASO=40 ;;
  rede80) F96B_ATRASO=80 ;;
  cpu) F73_CPUS=16-23 ;;
  preload|controle) ;;
  *) exit 64 ;;
esac
export F96B_CAMERA="$p/camera-perturbar.json" F73_SCOPE="$GUDE_UNIDADE-chromium"
export F73_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
export VK_ICD_FILENAMES="$VK_DRIVER_FILES"
unset LIBGL_ALWAYS_SOFTWARE
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$p/oficial/3d/medir-perturbar.mjs" \
  > "$p/log/p-$nome.jsonl" 2> "$p/log/p-$nome.err"
