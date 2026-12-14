set -euo pipefail
t=$1
cd "$t/aud"
grupo=$2 perfil=$3 dpr=$4 custo=$5 worker=$6
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE="gude-r7b1-chromium-$$"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export R5_LAUNCHER="$t/r5/navegador.sh"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
if [[ $perfil = software ]]; then unset VK_DRIVER_FILES; fi
export F73_CHROMIUM="$R5_CHROMIUM" F73_CPUS=8-15 F73_DPRS="$dpr" F84_CUSTO="$custo"
export F73_SCOPE="$R5_SCOPE" F73_TAMANHOS=1280x720 R5B_CONCORRENCIA=1
export R6B3_PISTA_V295="$t/portal-bumper-v295.json"
export R6B1_WORKER="$worker" R6B3_CONTROLE_WORKER="$worker" R6B1_BASE R6B1_REFS='[]' RGBA="$t/e/rgba"
mkdir -p "$RGBA"
for id in base 8 9 89 897 7; do
  if [[ $id = 7 && $grupo != ganho ]]; then continue; fi
  sha=$(git -C "$t/$id" rev-parse HEAD)
  if [[ $worker = 1 ]]; then sha=$(git merge-tree --write-tree "$sha" 97eb88f); fi
  if [[ $id = base ]]; then R6B1_BASE=$sha; continue; fi
  R6B1_REFS=$(jq -c --arg id "$id" --arg a "$sha" '.+[[$id,$a]]' <<< "$R6B1_REFS")
done
case $grupo in
  r5) cmd=(node "$t/r5/provar.mjs" "$perfil" "$dpr" "${7:-.}" pixel);;
  cortes)
    if [[ $perfil = software ]]; then perfil=b; fi
    cmd=(node "$t/f/provar.mjs" prova "$perfil" d4de034 "${7:-queda}");;
  ganho) export GANHOS="$t/e/ganho-$perfil.jsonl"; touch "$GANHOS"
    cmd=(node "$t/r5/provar.mjs" "$perfil" 1 . tempo);;
esac
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 15 "${cmd[@]}"
