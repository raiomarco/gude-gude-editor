#!/usr/bin/bash
set -euo pipefail
t=$1
nome=$2
r=$t/roteiros
r5="$t/bancada295/bancada/rodada-v2.9"
f85="$t/f85/prova/f81/3d"
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE="gude-f107-chromium-$$"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export R5_LAUNCHER="$r5/navegador.sh"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
x11=(xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28)
case "$nome" in
  checkpoint-sync) exec taskset -c 18 node --no-warnings "$r/checkpoint.mjs" "$t" desenho-cache;;
  checkpoint-worker) exec taskset -c 18 node --no-warnings "$r/fisica-worker.mjs" "$t" checkpoint;;
  codigos) node --no-warnings "$t/refs/bancada/f99a/roteiros/codigos.mjs" "$t"; exec node --no-warnings "$r/ligacao.mjs" "$t";;
  ganho|identidade|lru) exec "${x11[@]}" node --no-warnings "$r/$nome.mjs" "$t";;
esac
[[ $nome =~ ^(fluxo|r5|seis-cortes|miniaturas)-(rtx|software)-dpr([12])-([29])ms$ ]]
grupo=${BASH_REMATCH[1]} perfil=${BASH_REMATCH[2]} dpr=${BASH_REMATCH[3]} custo=${BASH_REMATCH[4]}
if [[ $perfil = software ]]; then unset VK_DRIVER_FILES; fi
export F73_CHROMIUM="$R5_CHROMIUM" F73_CPUS=4-11 F73_DPRS="$dpr" F84_CUSTO="$custo"
export F73_SCOPE="$R5_SCOPE" F73_TAMANHOS=1280x720 R5B_CONCORRENCIA=1
export R6B3_PISTA_V295="$t/portal-bumper-v295.json"
export R6B1_WORKER=1 R6B1_BASE=b340a53 R6B1_REFS
d=$(git rev-parse bb34b60)
w=$(git rev-parse 97eb88f477843a942b434c2fd9c52ca579350f21)
dw=$(git merge-tree --write-tree "$d" 6ff4580)
R6B1_REFS=$(jq -cn --arg d "$d" --arg w "$w" --arg dw "$dw" '[["desenho-cache",$d],["desenho-worker",$dw],["worker-sync",$w],["worker-testar-a4",$w]]')
echo "$R6B1_REFS" >&2
case $grupo in
  fluxo) cmd=(node "$r5/pixels-r6b3.mjs" "$perfil" "$dpr" '^ciclo/' pixel);;
  r5) cmd=(node "$r5/pixels-r6b3.mjs" "$perfil" "$dpr" '^(?!ciclo/)' pixel);;
  miniaturas) cmd=(node "$r5/pixels-r6b3.mjs" "$perfil" "$dpr" '' miniaturas);;
  seis-cortes)
    if [[ $perfil = software ]]; then perfil=b; fi
    cmd=(node "$f85/medir-r6b3.mjs" prova "$perfil" b340a53 queda);;
esac
exec "${x11[@]}" "${cmd[@]}"
