#!/usr/bin/bash
set -euo pipefail
t=$1
export F105_EVIDENCIAS="$t/evidencias" F105_LIMITE=$(( $(date +%s)+14400 ))
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE=gude-f105-trace-$$
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
for pista in "${@:2}"; do
  nome=perfil-$pista
  bash "$t/roteiros/carga.sh" "$nome" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$t/bancada/testar-ciclo/perfil.mjs" --so-ciclos --repetir 6 --pistas "$pista" "$t/original" > "$t/evidencias/$nome.log" 2> "$t/evidencias/$nome.err"
  printf '%s\t%s\t0\n' "$(date -Is)" "$nome" >> "$t/evidencias/etapas.tsv"
done
