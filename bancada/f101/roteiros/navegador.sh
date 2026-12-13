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
export F101_DIR="$raiz"
export R5_SCOPE="gude-f101-chromium-$$" F73_CPUS=4-11 F73_DPRS="$dpr" F84_CUSTO="$custo"
export F73_SCOPE="$R5_SCOPE" F73_TAMANHOS=1280x720 R5B_CONCORRENCIA=1
export R6B3_PISTA_V295="$raiz/portal-bumper-v295.json"
export R6B1_WORKER="$worker" R6B1_BASE=b340a53 R6B1_REFS
export R6B1_ALVOS=sincrono,worker
R6B1_REFS=$(jq -cn --arg a "$(git rev-parse c12d046)" --arg b "$(git rev-parse 6ff4580)" '[["sincrono",$a],["worker",$b]]')
echo "$R6B1_REFS" >&2
r5="$raiz/bancada295/bancada/rodada-v2.9"
f85="$raiz/f85/prova/f81/3d"
case $etapa in
  fluxo|r5)
    modo=pixel
    if [[ $etapa = fluxo ]]; then filtro="^ciclo/"; else filtro="^(?!ciclo/)"; fi
    comando=(node "$r5/pixels-r6b3.mjs" "$perfil" "$dpr" "$filtro" "$modo")
    ;;
  seis-cortes)
    if [[ $perfil = software ]]; then perfil=b; fi
    comando=(node "$f85/medir-r6b3.mjs" prova "$perfil" b340a53 "${filtro:-queda}")
    ;;
  *) exit 2 ;;
esac
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 "${comando[@]}"
