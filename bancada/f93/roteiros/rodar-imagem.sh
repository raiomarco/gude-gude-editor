#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
etapa=$1
export F93_CANDIDATA=$2
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
export R5_TMP="$TMPDIR" R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" R5_CPUS=4-11
export F73_CHROMIUM="$R5_CHROMIUM" F73_CPUS="$R5_CPUS" F73_PARAR_PROVA=1 R5B_REF="$F93_CANDIDATA"

perfil() {
  export GUDE_RTX3_PERFIL=$1 GUDE_RTX4_PERFIL=$1
  if [[ $1 == a ]]; then
    export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
    unset LIBGL_ALWAYS_SOFTWARE
  else
    export VK_DRIVER_FILES="${R5_CHROMIUM%/*}/vk_swiftshader_icd.json" LIBGL_ALWAYS_SOFTWARE=1
  fi
  export VK_ICD_FILENAMES="$VK_DRIVER_FILES"
}
rodar() {
  local nome=$1
  shift
  export R5_SCOPE="$GUDE_UNIDADE-$nome" F73_SCOPE="$GUDE_UNIDADE-$nome" F92_SCOPE="$GUDE_UNIDADE-$nome"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$@" > "$p/log/$nome.jsonl" 2> "$p/log/$nome.err"
}
for modo in ${F93_RASTERS:-rtx software}; do
  if [[ $modo == rtx ]]; then perfil a; raster=rtx; else perfil b; raster=b; fi
  for worker in ${F93_WORKERS:-0 1}; do
    export F93_WORKER=$worker F92_WORKER=$worker F92_BASE=5962194
    if [[ $etapa == arrasto ]]; then
      F92_LADOS=cd rodar "arrasto-$modo-w$worker" "$p/editor/editor.mjs" pixels "$p/editor-dados"
      continue
    fi
    if [[ $etapa == checkpoints ]]; then
      if [[ $worker == 1 ]]; then rodar "checkpoints-visual-$modo" "$p/checkpoints/scripts/browser-f94.mjs" pixels 'cima1|cima4|tudo-caro' 1,2; fi
      continue
    fi
    for custo in ${F93_CUSTOS:-2 9}; do
      export F93_CUSTO=$custo F84_CUSTO=$custo F73_PROVA_PISO_OCUPADO=1 F73_DPRS=1,2
      case "$etapa" in
        f73)
          export F73_TAMANHOS=1280x720,320x239,585x464,911x697,1920x1080
          rodar "f73-$modo-w$worker-$custo" "$p/oficial/3d/medir.mjs" prova "$raster" "$F93_CANDIDATA"
          ;;
        r5)
          for dpr in 1 2; do
            rodar "r5-$modo-w$worker-$custo-$dpr" "$p/oficial/bancada/rodada-v2.9/pixels.mjs" "$modo" "$dpr"
          done
          ;;
        cortes)
          export F73_TAMANHOS=1280x720
          rodar "cortes-f93-$modo-w$worker-$custo" "$p/cortes/f85-exec/prova/f81/3d/medir-f85.mjs" prova "$raster" "$F93_CANDIDATA" queda
          ;;
        *) exit 64 ;;
      esac
    done
  done
done
