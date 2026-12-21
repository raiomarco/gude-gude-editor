#!/bin/bash
set -eu
export VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node bancada/f135c/provar.mjs "$@"
