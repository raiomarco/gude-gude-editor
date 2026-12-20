set -euo pipefail
t=$1 a=$2
python3 -I "$a/tempo.py" "$t"
mkdir -p "$t/estresse" "$t/teste"
git show 240b7872:bancada/pistas-estresse/tudo-caro.json > "$t/estresse/tudo-caro.json"
git archive d0b95ec | tar x -C "$t/teste"
git -C "$t/teste" apply "$a/fracionario.patch"
export TMPDIR="$t/visual/tmp" F73_CHROMIUM="$t/chrome-linux64/chrome" F73_CPUS=16-23 F73_LAUNCHER="$t/visual/f/chromium.sh"
for repo in /tmp/gude-f119-base "$t/teste" /tmp/gude-f119-cand; do
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 15; done
  export F73_SCOPE=gude-f119-tempo-chromium-$$-$RANDOM
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 23 node "$t/tempo.mjs" "$repo" sw tudo-caro 1 4
done
