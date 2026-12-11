#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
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
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$@" > "$p/log/$nome${F96_ROTULO:-}.jsonl" 2> "$p/log/$nome${F96_ROTULO:-}.err" || { printf "%s\t%s\n" "$nome" "$?" >&2; falhas=1; }
}
falhas=0
for modo in ${F93_RASTERS:-rtx software}; do
  if [[ $modo == rtx ]]; then perfil a; raster=rtx; else perfil b; raster=b; fi
  for worker in ${F93_WORKERS:-0 1}; do
    export F93_WORKER=$worker F92_WORKER=$worker F92_BASE="${3:-ad3970f}"
    if [[ $etapa == arrasto ]]; then
      F92_LADOS=cd rodar "arrasto-$modo-w$worker" "$p/editor/editor.mjs" pixels "$p/editor-dados"
      continue
    fi
    if [[ $etapa == checkpoints ]]; then
      if [[ $worker == 1 ]]; then rodar "checkpoints-visual-$modo" "$p/checkpoints/scripts/browser-f94.mjs" pixels 'cima1|cima4|tudo-caro' 1,2; fi
      continue
    fi
    export F96_ADAPTADOR=0
    if [[ $worker == 1 && $F92_BASE != ad3970f ]]; then F96_ADAPTADOR=1; fi
    for custo in ${F93_CUSTOS:-2 9}; do
      export F93_CUSTO=$custo F84_CUSTO=$custo F73_PROVA_PISO_OCUPADO=1 F73_DPRS=1,2

      if [[ $etapa == f73 && $custo == alternado ]]; then export F93_CUSTO=0; fi
      case "$etapa" in
        isolada)
          export F73_TAMANHOS=1920x1080 F73_FILTRO='^cima4-queda-2$' F93_CUSTO=0 F96B_ISOLAR=1
          rodar "isolada-$modo-w$worker" "$p/oficial/3d/medir.mjs" prova "$raster" "$F93_CANDIDATA"
          ;;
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
exit "$falhas"
