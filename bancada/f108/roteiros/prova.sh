#!/usr/bin/bash
set -euo pipefail
t=$1
nome=$2
r=$t/roteiros
r5="$t/bancada295/bancada/rodada-v2.9"
f85="$t/f85/prova/f81/3d"
export TMPDIR="$t/tmp" R5_TMP="$t/tmp" R5_SCOPE="gude-f108-chromium-$$"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export R5_LAUNCHER="$r5/navegador.sh"
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
x11=(xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28)
case "$nome" in
  grupo) exec bash "$r/fisica-grupo.sh" "$t";;
  paridade|codigos|limite) exec taskset -c 18 node --no-warnings "$r/$nome.mjs" "$t";;
  ganho|confirmar) exec "${x11[@]}" node --no-warnings "$r/ganho.mjs" "$t" "$nome";;
esac
[[ $nome =~ ^(fluxo|r5|seis-cortes)-(rtx|software)-dpr([12])-([29])ms$ ]]
grupo=${BASH_REMATCH[1]} perfil=${BASH_REMATCH[2]} dpr=${BASH_REMATCH[3]} custo=${BASH_REMATCH[4]}
if [[ $perfil = software ]]; then unset VK_DRIVER_FILES; fi
export F73_CHROMIUM="$R5_CHROMIUM" F73_CPUS=4-11 F73_DPRS="$dpr" F84_CUSTO="$custo"
export F73_SCOPE="$R5_SCOPE" F73_TAMANHOS=1280x720 R5B_CONCORRENCIA=1
export R6B3_PISTA_V295="$t/portal-bumper-v295.json"
export R6B1_WORKER=1 R6B1_BASE=b340a53 R6B1_REFS
R6B1_REFS='[]'
for id in zoom hover lados codificar; do
  sha=$(git -C "$t/$id" rev-parse HEAD)
  arvore=$(git merge-tree --write-tree "$sha" 97eb88f)
  R6B1_REFS=$(jq -c --arg id "$id" --arg a "$sha" --arg b "$arvore" '.+[[$id,$a],[($id+"-worker"),$b]]' <<< "$R6B1_REFS")
done
echo "$R6B1_REFS" >&2
case $grupo in
  fluxo) cmd=(node "$r5/pixels-r6b3.mjs" "$perfil" "$dpr" '^ciclo/' pixel);;
  r5) cmd=(node "$r5/pixels-r6b3.mjs" "$perfil" "$dpr" '^(?!ciclo/)' pixel);;

  seis-cortes)
    if [[ $perfil = software ]]; then perfil=b; fi
    cmd=(node "$f85/medir-r6b3.mjs" prova "$perfil" b340a53 queda);;
esac
exec "${x11[@]}" "${cmd[@]}"
