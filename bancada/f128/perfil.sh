set -euo pipefail
export TMPDIR=$PWD/tmp F73_LAUNCHER=$PWD/a/chromium.sh
rodar(){
  uptime
  while ! awk 'NR==1{exit $1>60}' /proc/loadavg; do sleep 30; uptime; done
  if [[ $p == rtx ]];then export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json;else unset VK_DRIVER_FILES;fi
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' node "$@"
}
