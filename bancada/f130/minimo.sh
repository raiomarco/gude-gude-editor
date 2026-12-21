set -eu
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json TMPDIR=$PWD/tmp
echo '<!doctype html>' > minimo.html
xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node minimo.mjs >"dados/$1.jsonl"
