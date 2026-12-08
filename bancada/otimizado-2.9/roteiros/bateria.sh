#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
export R5_TMP="$pasta"
export R5_CHROMIUM="$HOME/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"
export F73_CHROMIUM="$R5_CHROMIUM"
seq=0
falhou=0
rodar() {
  local perfil=$1 arquivo=$2
  shift 2
  seq=$((seq + 1))
  export R5_SCOPE="$R5B_UNIDADE-$seq-chromium"
  export F73_SCOPE="$R5_SCOPE"
  case "$perfil" in
    b|software) export R5_CPUS=20-27 ;;
    rtx) export R5_CPUS=4-11 ;;
    *) return 2 ;;
  esac
  export F73_CPUS="$R5_CPUS"
  taskset -c "$R5_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 node "$@" > "$pasta/$arquivo"
}
if [[ $1 == fumaça ]]; then
  export R5B_REF=$2 F73_DPRS=1 F73_PROVA_PISO_OCUPADO=1
  for perfil in rtx b; do
    rodar "$perfil" "f73-fumaca-$perfil.jsonl" "$pasta/3d/medir.mjs" prova "$perfil" "$2" 'tudo-caro-queda-1' || falhou=1
  done
  for perfil in rtx software; do
    rodar "$perfil" "r5-fumaca-$perfil.jsonl" "$pasta/bancada/rodada-v2.9/pixels.mjs" "$perfil" 1 'portas|desenho|abertura|editor/peca' || falhou=1
  done
elif [[ $1 == prova || $1 == retomada ]]; then
  export R5B_REF=$2 F73_PROVA_PISO_OCUPADO=1 F73_TAMANHOS=1280x720,320x239,585x464,911x697,1920x1080
  perfil=$3
  if [[ "$perfil" == rtx ]]; then
    perfil_r5=rtx
  else
    perfil_r5=software
  fi
  if [[ $# == 4 ]]; then
    export R5B_PAGES=$4
    rotulo=pagina
  else
    rotulo=app
  fi
  if [[ $1 == retomada ]]; then
    export R5B_RETOMAR="$pasta/f73-$rotulo-$perfil.jsonl" R5B_CONCORRENCIA=2
    rodar "$perfil" "f73-$rotulo-$perfil-retomada.jsonl" "$pasta/3d/medir-paralelo.mjs" prova "$perfil" "$2" || falhou=1
  else
    rodar "$perfil" "f73-$rotulo-$perfil.jsonl" "$pasta/3d/medir.mjs" prova "$perfil" "$2" || falhou=1
  fi
  for dpr in 1 2; do
    rodar "$perfil" "r5-$rotulo-$perfil-$dpr.jsonl" "$pasta/bancada/rodada-v2.9/pixels.mjs" "$perfil_r5" "$dpr" || falhou=1
  done
elif [[ $1 == paredes ]]; then
  export R5B_REF=$2
  rodar b "r5-paredes-b-2.jsonl" "$pasta/bancada/rodada-v2.9/pixels.mjs" software 2 'f52/cima1|abertura'
  export F73_DPRS=2 F73_TAMANHOS=1280x720,320x239,585x464,911x697,1920x1080
  export F73_REPRODUCOES_V27=2 F73_IDS_ABERTURA=v27,candidata
  rodar b "abertura-paredes-b.jsonl" "$pasta/3d/medir.mjs" abertura b "$2" normal
elif [[ $1 == iframes ]]; then
  export F45_TEMP="$pasta"
  for perfil in rtx b; do
    if [[ $perfil == rtx ]]; then
      export F45_CHROMIUM_CPUS=4-11
      id=a
    else
      export F45_CHROMIUM_CPUS=20-27
      id=b
    fi
    export F45_SCOPE="$R5B_UNIDADE-$perfil-pagina"
    export F45_SMOKE=0
    if [[ $perfil == rtx ]]; then export F45_SMOKE=1; fi
    export R5B_PAGES=$2 R5B_REF=$3
    export F73_TAMANHOS=585x464,1280x720 F73_REPRODUCOES_V27=5 R5B_CONCORRENCIA=2
    rodar "$perfil" "f73-pagina-$perfil.jsonl" "$pasta/3d/medir-paralelo.mjs" prova "$perfil" "$3" normal || falhou=1
    perfil_r5=software
    if [[ "$perfil" == rtx ]]; then perfil_r5=rtx; fi
    for dpr in 1 2; do
      rodar "$perfil" "r5-pagina-$perfil-$dpr.jsonl" "$pasta/bancada/rodada-v2.9/pixels.mjs" "$perfil_r5" "$dpr" 'editor|abertura' || falhou=1
    done
    rodar "$perfil" "pagina-$perfil-execucao.log" "$pasta/iframes/testar.mjs" "$2"       "$pasta/iframes-$perfil.jsonl" "$id-1" "$id-2" || falhou=1
  done
elif [[ $1 == medida ]]; then
  export R5B_REF=$2 F73_PARES=3 F73_MS=2500
  for perfil in b rtx; do
    rodar "$perfil" "medida-$perfil.jsonl" "$pasta/3d/medir.mjs" janela "$perfil" "$2" 'cima4-.*-1|tudo-caro-queda-1' || falhou=1
    perfil_r5=software
    if [[ "$perfil" == rtx ]]; then perfil_r5=rtx; fi
    rodar "$perfil" "medida-editor-$perfil.jsonl" "$pasta/bancada/rodada-v2.9/pixels.mjs" "$perfil_r5" 1 'arrasto|preparo' tempo || falhou=1
  done
elif [[ $1 == medida-rtx-principal ]]; then
  export F73_PARES=3 F73_MS=2500 F73_SEM_WORKER=candidata
  rodar rtx medida-rtx-principal.jsonl "$pasta/3d/medir.mjs" janela rtx "$2" 'cima4-queda-1|tudo-caro-queda-1' || falhou=1
else
  exit 2
fi
exit "$falhou"
