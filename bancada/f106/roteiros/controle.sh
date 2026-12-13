#!/usr/bin/bash
set -euo pipefail
t=$1
r=$t/roteiros
e=$t/evidencias/controle
mkdir -p "$e"
export F106_EVIDENCIAS="$e"
if [[ ! -s "$e/limite" ]]; then echo $(( $(date +%s)+10800 )) > "$e/limite"; fi
export F106_LIMITE=$(cat "$e/limite")
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE=gude-f106-controle-$$
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
m=$t/bancada/testar-ciclo
python3 -I "$r/instrumentar.py" "$t"
node --check "$m/controle.mjs"
for rep in 1 2 3; do
  for pista in maratona longa; do
    nome=memoria-$pista-$rep
    if [[ -s "$e/etapas.tsv" ]] && grep -qP "\t$nome\t.*\t0$" "$e/etapas.tsv"; then continue; fi
    while true; do
      id=$nome-$(date +%s)
      rc=0
      bash "$r/carga.sh" "$id" env F106_RODADA="$rep" python3 -I "$r/frequencia.py" "$e/$id" \
        xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$m/controle.mjs" \
        --so-ciclos --ciclos 30 --pistas "$pista" "$t/base" "$t/memoria" "$t/base" 2> "$e/$id.err" || rc=$?
      printf '%s\t%s\t%s\t%d\n' "$(date -Is)" "$nome" "$id" "$rc" | tee -a "$e/etapas.tsv"
      if (( rc==0 )); then break; fi
      if (( rc!=76 )); then exit "$rc"; fi
    done
  done
done
