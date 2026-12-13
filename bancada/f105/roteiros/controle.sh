#!/usr/bin/bash
# Controle A/A dedicado. A, B, A2 em rotação. Executar na árvore de corridas.
set -euo pipefail
t=$1
r=$t/roteiros
e=$t/evidencias
export F105_EVIDENCIAS="$e" F105_LIMITE=$(( $(date +%s)+21600 ))
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE=gude-f105-controle-$$
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
m="$t/bancada/testar-ciclo"
sed 's/lado ? 1 : 2/lado === 1 ? 1 : 2/; s/lado ? 0 : 1/lado === 1 ? 0 : 1/' "$m/medir-f94.mjs" > "$m/controle.mjs"
for rep in 1 2 3; do
  nome=memoria-controle-$rep
  bash "$r/carga.sh" "$nome" env F105_RODADA="$rep" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$m/controle.mjs" --so-ciclos --ciclos 30 --pistas maratona "$t/base" "$t/ciclo" "$t/base" > "$e/$nome.log" 2> "$e/$nome.err"
  printf '%s\t%s\t0\n' "$(date -Is)" "$nome" >> "$e/etapas.tsv"
done
python3 -I "$r/controle.py" "$e" > "$e/controle.jsonl"
