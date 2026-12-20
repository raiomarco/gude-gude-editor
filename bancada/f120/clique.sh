set -euo pipefail
t=$1 a=$2
python3 -I "$a/clique.py" "$t" "$a"
export TMPDIR="$t/visual/tmp" F73_CHROMIUM="$t/chrome-linux64/chrome" F73_CPUS=24-27 F73_LAUNCHER="$t/visual/f/chromium.sh"
for repo in base direita direita base; do
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
  export F73_SCOPE=gude-f120-clique-chromium-$$-$RANDOM
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 27 node "$t/clique.mjs" "/tmp/gude-f120-$repo" sw tudo-caro 1 4
done
