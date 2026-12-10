#!/usr/bin/bash
set -euo pipefail
etapa=${1:?Informe a etapa}
roteiros=$(cd "$(dirname "$0")" && pwd)
evidencias=$roteiros/../evidencias
pasta=/tmp/gude-rtx-f89b-f90
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export R5_TMP=$TMPDIR R5_CPUS=4-11 F73_CHROMIUM="$R5_CHROMIUM" F73_CPUS=4-11
export F89_SHA=6b9c0c9c20068d0d2e88ef1b19021d774e7af05d
export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
unset LIBGL_ALWAYS_SOFTWARE
if [[ $etapa == a-fps ]]; then
  export VK_DRIVER_FILES="${R5_CHROMIUM%/*}/vk_swiftshader_icd.json" LIBGL_ALWAYS_SOFTWARE=1
fi
export VK_ICD_FILENAMES="$VK_DRIVER_FILES"
janela() {
  timeout --kill-after=15s "${GUDE_LIMITE:-45m}" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$@"
}
r5=$pasta/a/prova/f81/bancada/rodada-v2.9/pixels.mjs
caso=${GUDE_CASO:-}
caso=${caso//\//-}
case $etapa in
  a-fluxo|a-controle)
    for dpr in ${GUDE_DPRS:-1 2}; do
      export R5_SCOPE="$GUDE_UNIDADE-$dpr"
      janela "$r5" rtx "$dpr" worker-testar pixel > "$evidencias/$etapa-$caso-$dpr.jsonl"
    done
    ;;
  a-fps)
    export R5_SCOPE="$GUDE_UNIDADE-dpr1"
    janela "$r5" software 1 worker-testar tempo > "$evidencias/$etapa${GUDE_SUFIXO:-}.jsonl"
    ;;
  a-cortes|b-cortes)
    export F73_TAMANHOS=1280x720 F73_DPRS=1,2
    cortes=$pasta/a/prova/f81/3d/medir-f85.mjs
    sha=$F89_SHA
    workers="w0 w1"
    if [[ $etapa == b-cortes ]]; then
      sha=7097c4f2e8326e740e1c99ba5ccf28b5b45966bc
      workers=w0
    fi
    status=0
    for custo in ${GUDE_CUSTOS:-2 9}; do
      for worker in ${GUDE_WORKERS:-$workers}; do
        export F84_CUSTO=$custo F73_SCOPE="$GUDE_UNIDADE-$worker-$custo"
        if [[ $worker == w0 ]]; then
          export F73_SEM_WORKER=candidata,otimizado
        else
          unset F73_SEM_WORKER
        fi
        janela "$cortes" prova rtx "$sha" "${GUDE_CORTE:-queda}" > "$evidencias/$etapa-$worker-$custo.jsonl" || status=1
      done
    done
    exit "$status"
    ;;
  b-fluxo|b-controle)
    r5=$pasta/b/r5/bancada/rodada-v2.9/pixels-f90.mjs
    for dpr in ${GUDE_DPRS:-1 2}; do
      export R5_SCOPE="$GUDE_UNIDADE-$dpr"
      janela "$r5" rtx "$dpr" '^(portas|ciclo)/' pixel > "$evidencias/$etapa-$caso-$dpr.jsonl"
    done
    ;;
  *)
    exit 2
    ;;
esac
