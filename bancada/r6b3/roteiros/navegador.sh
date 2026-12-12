#!/usr/bin/bash
set -euo pipefail
raiz=$1
etapa=$2
perfil=$3
dpr=$4
custo=${5:-2}
worker=${6:-0}
filtro=${7:-}
export TMPDIR="$raiz/tmp" R5_TMP="$raiz/tmp"
mkdir -p "$TMPDIR"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CHROMIUM="$R5_CHROMIUM"
export R5_SCOPE="gude-r6b3-chromium-$$" F73_CPUS=4-11 F73_DPRS="$dpr" F84_CUSTO="$custo"
export F73_SCOPE="$R5_SCOPE" F73_TAMANHOS=1280x720 R5B_CONCORRENCIA=1
export R6B3_PISTA_V295="$raiz/portal-bumper-v295.json"
export R6B1_WORKER="$worker" R6B1_BASE=b340a53 R6B1_REFS
if [[ ${R6B3_CONTROLE_WORKER:-0} = 1 ]]; then R6B1_BASE=$(git rev-parse v295/worker-testar-a4); fi
IFS=, read -r -a nomes <<< "${R6B1_ALVOS:-desenho-cache,diagnostico-testar,worker-testar-a4}"
refs=()
for nome in "${nomes[@]}"; do
  if [[ $worker = 1 && $nome = desenho-cache ]]; then
    ref=$(git merge-tree --write-tree "v295/$nome" v295/worker-testar-a4)
  elif [[ $worker = 1 && $nome = diagnostico-testar ]]; then
    ref=$(cat "$raiz/arvore-diagnostico-worker")
  else
    ref=$(git rev-parse "v295/$nome")
  fi
  refs+=("$(jq -cn --arg a "$nome" --arg b "$ref" '[$a,$b]')")
done
R6B1_REFS=$(printf '%s\n' "${refs[@]}" | jq -sc .)
r5="$raiz/bancada295/bancada/rodada-v2.9"
f85="$raiz/f85/prova/f81/3d"
case $etapa in
  r5|tempo|miniaturas)
    modo=$etapa
    if [[ $etapa = r5 ]]; then modo=pixel; fi
    comando=(node "$r5/pixels-r6b3.mjs" "$perfil" "$dpr" "$filtro" "$modo")
    ;;
  seis-cortes)
    if [[ $perfil = software ]]; then perfil=b; fi
    comando=(node "$f85/medir-r6b3.mjs" prova "$perfil" b340a53 "${filtro:-queda}")
    ;;
  *) exit 2 ;;
esac
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 "${comando[@]}"
