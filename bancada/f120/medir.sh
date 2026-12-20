set -euo pipefail
t=$1 a=$2
python3 -I "$a/medir.py" "$t" "$a"
export TMPDIR="$t/visual/tmp" F73_CHROMIUM="$t/chrome-linux64/chrome" F73_CPUS=16-23 F73_LAUNCHER="$t/visual/f/chromium.sh"
for id in ${5:-tudo-caro canhoes-198 cima4}; do
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
  export F73_SCOPE=gude-f120-medir-chromium-$$-$RANDOM
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 23 node "$t/medir.mjs" "/tmp/gude-f120-${3:-base}" sw "$id" "${4:-operacoes,junto,anterior}" "${6:-4}"
done
