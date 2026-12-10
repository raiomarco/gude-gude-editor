#!/usr/bin/bash
set -euo pipefail
d=/tmp/gude-rtx4-test
export TMPDIR="$d" F73_CPUS=4-11
for perfil in a b; do
  export GUDE_RTX4_PERFIL="$perfil" F92_SCOPE="gude-rtx4-f91-janela-$perfil-$$"
  export F91_HISTORICO="$d/logs/f91-janela-$perfil.jsonl"
  touch "$F91_HISTORICO"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 \
    node "$d/tempos-f91/scripts/browser-retomavel.mjs" tempos \
    >> "$F91_HISTORICO" 2>> "$d/logs/f91-janela-$perfil.err"
done
