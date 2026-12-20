set -euo pipefail
t=$1 a=$2
python3 -I "$a/camada.py" "$t" "$a"
export TMPDIR="$t/visual/tmp" F73_CHROMIUM="$t/chrome-linux64/chrome" F73_CPUS=16-23 F73_LAUNCHER="$t/visual/f/chromium.sh"
for p in sw rtx; do
  if [[ $p = rtx ]]; then export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json; fi
  for id in tudo-caro cima4 canhoes-198; do
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
    export F73_SCOPE=gude-f120-camada-chromium-$$-$RANDOM
    xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 23 node "$t/camada.mjs" /tmp/gude-f120-base "$p" "$id"
  done
done
