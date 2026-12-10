#!/usr/bin/bash
set -euo pipefail
d=/tmp/gude-rtx4-test
export TMPDIR="$d" F73_CPUS=4-11
for perfil in a b; do
  export GUDE_RTX4_PERFIL="$perfil" F92_SCOPE="gude-rtx4-f91-janela-$perfil-$$"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 \
    node "$d/tempos-f91/scripts/browser.mjs" tempos \
    > "$d/logs/f91-janela-$perfil.jsonl" 2> "$d/logs/f91-janela-$perfil.err"
done
