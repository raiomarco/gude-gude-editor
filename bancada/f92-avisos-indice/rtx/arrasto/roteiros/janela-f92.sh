#!/usr/bin/bash
set -euo pipefail
d=/tmp/gude-rtx4-test
modo=$1
export TMPDIR="$d" F73_CPUS=4-11
perfis=(a)
if [[ "$modo" == ganho ]]; then perfis+=(b); fi
for perfil in "${perfis[@]}"; do
  export GUDE_RTX4_PERFIL="$perfil" F92_SCOPE="gude-rtx4-f92-$modo-$perfil-$$"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 \
    node "$d/editor-f92/editor.mjs" "$modo" "$d" \
    > "$d/logs/f92-editor-$modo-$perfil.jsonl" 2> "$d/logs/f92-editor-$modo-$perfil.err"
done
