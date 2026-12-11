#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f94-provas
etapa=$1
shift
export PLAYWRIGHT_MODULE="$HOME/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright"
export R5_TMP="$TMPDIR" R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome" R5_CPUS=4-11
export F73_CHROMIUM="$R5_CHROMIUM" F73_CPUS="$R5_CPUS" F92_CPUS="$R5_CPUS"
export F73_PARAR_PROVA=1
export R5B_REF=5962194110a50d59a8161118c8683b69fc7222bc
define_perfil() {
  if [[ $1 == rtx ]]; then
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
  export R5_SCOPE="$GUDE_UNIDADE-$nome"
  export F73_SCOPE="$R5_SCOPE" F92_SCOPE="$R5_SCOPE"
  xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$@" > "$p/log/$nome.jsonl" 2> "$p/log/$nome.err"
}
case "$etapa" in
  superficies)
    for perfil in ${F94_PERFIS:-rtx software}; do
      define_perfil "$perfil"
      for dpr in ${F94_DPRS:-1 2}; do
        rodar "superficies-$perfil-$dpr" "$p/superficies.mjs" "$perfil" "$dpr"
      done
    done
    ;;
  ciclo)
    for perfil in ${F94_PERFIS:-rtx software}; do
      define_perfil "$perfil"
      for dpr in ${F94_DPRS:-1 2}; do
        rodar "ciclo-$perfil-$dpr" "$p/bancada/rodada-v2.9/pixels-f90.mjs" "$perfil" "$dpr" '^(portas|ciclo)/' pixel
      done
    done
    ;;
  editor)
    for perfil in ${F94_PERFIS:-rtx software}; do
      define_perfil "$perfil"
      export GUDE_RTX4_PERFIL=a
      if [[ $perfil == software ]]; then export GUDE_RTX4_PERFIL=b; fi
      F92_LADOS=ab rodar "arrasto-$perfil-v29" "$p/editor/editor.mjs" pixels "$p/avisos"
      F92_LADOS=cd rodar "arrasto-$perfil-otimizada" "$p/editor/editor.mjs" pixels "$p/arrasto-otimizada"
    done
    ;;
  cortes)
    projeto=$1
    case "$projeto" in
      ciclo) base=a174470; candidata=2723077 ;;
      avisos) base=a174470; candidata=3764bc8 ;;
      avisos-otimizada) base=fbe8957; candidata=dab653f ;;
      integrada) base=fbe8957; candidata=5962194 ;;
    esac
    export F73_TAMANHOS=1280x720 F73_DPRS=1,2
    for perfil in ${F94_PERFIS:-rtx software}; do
      define_perfil "$perfil"
      case "$perfil" in
        rtx) medir="$p/cortes/rtx/medir-f85.mjs"; raster=rtx; export F92_CHROMIUM="$F73_CHROMIUM" ;;
        software) medir="$p/cortes/f85-exec/prova/f81/3d/medir-f85.mjs"; raster=b
          export F92_CHROMIUM="$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell" ;;
      esac
      for worker in ${F94_WORKERS:-0 1}; do
        export F92_WORKER=$worker F92_BASE=$base
        produto=$candidata
        roteiro=$medir
        rotulo=$perfil
        unset F94_ACIONADOR_F89
        if [[ $worker == 1 && ( $projeto == ciclo || $projeto == avisos ) ]]; then
          export F92_BASE=6b9c0c9 F94_ACIONADOR_F89=1
          roteiro="${medir%.mjs}-a4.mjs"
          rotulo="$perfil-a4"
          if [[ $projeto == ciclo ]]; then
            produto=$(cat "$p/arvore-ciclo-worker-a4")
          else
            produto=$(git merge-tree --write-tree "$F92_BASE" "$candidata")
          fi
        fi
        for custo in ${F94_CUSTOS:-2 9}; do
          export F84_CUSTO=$custo
          rodar "cortes-$projeto-$rotulo-w$worker-$custo" "$roteiro" prova "$raster" "$produto" queda
        done
      done
    done
    ;;
  cortes-a4)
    define_perfil rtx
    export F73_TAMANHOS=1280x720 F73_DPRS=1,2 F92_BASE=6b9c0c9 F92_WORKER=1 F84_CUSTO=2
    export F94_ACIONADOR_F89=1 F92_CHROMIUM="$F73_CHROMIUM"
    produto=$(cat "$p/arvore-ciclo-worker-a4")
    rodar "cortes-ciclo-rtx-a4-w1-2" "$p/cortes/rtx/medir-f85-a4.mjs" prova rtx "$produto" "${F94_CASO:-queda}"
    ;;
  oficial)
    export F73_PROVA_PISO_OCUPADO=1 F73_TAMANHOS=1280x720,320x239,585x464,911x697,1920x1080 F73_DPRS=1,2
    for perfil in ${F94_PERFIS:-rtx software}; do
      define_perfil "$perfil"
      raster=rtx
      if [[ $perfil == software ]]; then raster=b; fi
      for worker in ${F94_WORKERS:-0 1}; do
        for custo in ${F94_CUSTOS:-2 9}; do
          export F94_WORKER=$worker F94_CUSTO=$custo
          rodar "f73-$perfil-w$worker-$custo" "$p/oficial/3d/medir.mjs" prova "$raster" "$R5B_REF"
          for dpr in ${F94_DPRS:-1 2}; do
            rodar "r5-$perfil-w$worker-$custo-$dpr" "$p/oficial/bancada/rodada-v2.9/pixels.mjs" "$perfil" "$dpr"
          done
        done
      done
    done
    ;;
  checkpoints)
    for perfil in ${F94_PERFIS:-rtx software}; do
      define_perfil "$perfil"
      export GUDE_RTX3_PERFIL=a
      if [[ $perfil == software ]]; then export GUDE_RTX3_PERFIL=b; fi
      rodar "checkpoints-visual-$perfil" "$p/checkpoints/scripts/browser-f94.mjs" pixels 'cima1|cima4|tudo-caro' 1,2
    done
    ;;
  memoria)
    define_perfil "${F94_PERFIL_MEMORIA:-rtx}"
    export F90_CHROMIUM="$R5_CHROMIUM"
    rodar "medidas-${F94_PERFIL_MEMORIA:-rtx}" "$p/bancada/testar-ciclo/medir-f94.mjs" --so-ciclos --ciclos 30 --repetir 3 "$p/src/a174470" "$p/src/7097c4f" "$p/src/2723077"
    ;;
  *) exit 64 ;;
esac
