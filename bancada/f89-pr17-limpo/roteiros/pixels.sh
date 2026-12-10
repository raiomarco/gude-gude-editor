#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f89-provas
prova=$pasta/prova
f81=$prova/f81
r5=$f81/bancada/rodada-v2.9
export F89_SHA=${1:?Informe a revisão}
modo=${2:-tudo}
export R5_TMP=$TMPDIR
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
status=0
etapa() {
  local nome=$1 codigo=0
  shift
  printf 'início %s %s\n' "$nome" "$(date -Is)"
  "$@" || codigo=$?
  printf 'fim %s %s saída=%s\n' "$nome" "$(date -Is)" "$codigo"
  if (( codigo )); then status=1; fi
}
r5() {
  local raster=$1 dpr=$2 etapa=$3
  export R5_SCOPE="$R5B_UNIDADE-r5-$raster-$dpr-$etapa"
  export R5_CPUS=4-11
  taskset -c "$R5_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
    taskset -c 28 node "$r5/pixels.mjs" "$raster" "$dpr" 'worker-testar' "$etapa" \
    > "$f81/evidencias/r5-$raster-$dpr-$etapa.jsonl"
}
if [[ $modo == tudo || $modo == fps ]]; then
  etapa fps r5 software 1 tempo
fi
if [[ $modo == tudo || $modo == r5 ]]; then
  for raster in software rtx; do
    for dpr in 1 2; do
      etapa "r5-$raster-$dpr" r5 "$raster" "$dpr" pixel
    done
  done
fi
if [[ $modo == tudo || $modo == f85 ]]; then
  etapa seis-cortes bash "$prova/prova-extra-f85.sh" "$F89_SHA"
  etapa conferir-camera node "$prova/conferir-camera-f85.mjs" "$f81/evidencias" > "$pasta/conferencia-camera.log" 2>&1
fi
exit "$status"
