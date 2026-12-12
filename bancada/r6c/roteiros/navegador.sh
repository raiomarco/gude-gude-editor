#!/usr/bin/bash
set -euo pipefail
t=$1
etapa=$2
perfil=$3
worker=${4:-0}
custo=${5:-2}
dpr=${6:-1,2}
filtro=${7:-}
sha=$(git rev-parse "$(cat "$t/candidata.sha")")
export TMPDIR="$t/tmp" R5_TMP="$t/tmp"
mkdir -p "$TMPDIR"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CHROMIUM="$R5_CHROMIUM" R5_CPUS=4-11 F73_CPUS=4-11
export R6C_SCOPE="gude-r6c-$etapa-chromium-$$" F73_SCOPE R5_SCOPE F92_SCOPE
F73_SCOPE=$R6C_SCOPE R5_SCOPE=$R6C_SCOPE F92_SCOPE=$R6C_SCOPE
export F93_WORKER=$worker F92_WORKER=$worker F93_CUSTO=$custo F84_CUSTO=$custo F73_DPRS=$dpr
export F73_PARAR_PROVA=1 F73_PROVA_PISO_OCUPADO=1 F73_TAMANHOS=${R6C_TAMANHOS:-1280x720,320x239,585x464,911x697,1920x1080}
export F92_BASE=b340a53 R5B_REF=$sha GUDE_RTX3_PERFIL=$perfil GUDE_RTX4_PERFIL=$perfil
export R6C_PISTA_V295="$t/portal-bumper-v295.json"
case $perfil in
  a) f73=rtx; r5=rtx
     export VK_DRIVER_FILES=/usr/share/vulkan/icd.d/nvidia_icd.json
     unset LIBGL_ALWAYS_SOFTWARE ;;
  b) f73=b; r5=software
     export VK_DRIVER_FILES="${R5_CHROMIUM%/*}/vk_swiftshader_icd.json"
     export LIBGL_ALWAYS_SOFTWARE=1 ;;
  *) exit 2 ;;
esac
export VK_ICD_FILENAMES=$VK_DRIVER_FILES
case $etapa in
  f73) comando=("$t/oficial/3d/medir.mjs" prova "$f73" "$sha" "$filtro") ;;
  cortes)
    export F73_TAMANHOS=1280x720
    comando=("$t/cortes/f85-exec/prova/f81/3d/medir-f85.mjs" prova "$f73" "$sha" "${filtro:-queda}") ;;
  r5) comando=("$t/oficial/bancada/rodada-v2.9/pixels.mjs" "$r5" "$dpr" "$filtro") ;;
  checkpoints) comando=("$t/checkpoints/scripts/browser-f94.mjs" pixels "${filtro:-cima1|cima4|tudo-caro}" "$dpr") ;;
  arrasto) export F92_LADOS=cd
    comando=("$t/editor/editor.mjs" pixels "$t/editor-dados") ;;
  fps) export F73_TAMANHOS=1280x720
    comando=("$t/oficial/3d/medir.mjs" janela "$f73" "$sha" 'cima4-normal') ;;
  tempo-checkpoints)
    comando=("$t/checkpoints/scripts/browser-f94.mjs" tempos "${filtro:-cima4}") ;;
  tempo-abertura) comando=("$t/tempos.mjs" preparo "$perfil" "$t/base" "$t/candidata" 5) ;;
  tempo-arrasto) export F92_LADOS=cd
    comando=("$t/editor/editor.mjs" ganho "$t/editor-dados") ;;
  *) exit 2 ;;
esac
exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "${comando[@]}"
