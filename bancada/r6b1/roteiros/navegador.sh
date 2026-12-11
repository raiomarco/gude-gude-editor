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
export R5_SCOPE="gude-r6b1-chromium-$$"
export F73_SCOPE="$R5_SCOPE"
export F73_CPUS=4-11 F73_DPRS="$dpr" F84_CUSTO="$custo" F73_TAMANHOS=1280x720 R5B_CONCORRENCIA=1
export R6B1_WORKER="$worker"
export R6B1_COMBINADA
R6B1_COMBINADA=$(git merge-tree --write-tree v295/grade-fina v295/preparar-pista)
r5="$raiz/bancada295/bancada/rodada-v2.9"
f85="$raiz/f85/prova/f81/3d"

case $etapa in
  r5|tempo)
    modo=pixel
    if [[ $etapa = tempo ]]; then modo=tempo; fi
    exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp'       taskset -c 28 node "$r5/pixels-r6b1.mjs" "$perfil" "$dpr" "$filtro" "$modo"
    ;;
  seis-cortes)
    if [[ $perfil = software ]]; then perfil=b; fi
    alvos=${R6B1_ALVOS:-grade-fina,preparar-pista,codificar,ima-editor,combinada}
    export R6B1_BASE R6B1_REFS
    R6B1_BASE=b340a53
    if [[ $worker = 1 ]]; then
      R6B1_BASE=$(git merge-tree --write-tree b340a53 origin/v29/worker-testar-a4)
    fi
    refs=()
    IFS=, read -r -a nomes <<< "$alvos"
    for nome in "${nomes[@]}"; do
      if [[ $nome = combinada ]]; then
        ref=$R6B1_COMBINADA
        if [[ $worker = 1 ]]; then
          pai=$(git -c user.name='Bancada GUDE' -c user.email='bancada@localhost' commit-tree             "$ref" -p v295/grade-fina -p v295/preparar-pista -m 'Árvore de teste R6b-1')
          ref=$(git merge-tree --write-tree "$pai" origin/v29/worker-testar-a4)
        fi
      elif [[ $worker = 1 ]]; then
        ref=$(git merge-tree --write-tree "v295/$nome" origin/v29/worker-testar-a4)
      else
        ref=$(git rev-parse "v295/$nome")
      fi
      refs+=("$(jq -cn --arg a "$nome" --arg b "$ref" '[$a,$b]')")
    done
    R6B1_REFS=$(printf '%s\n' "${refs[@]}" | jq -sc .)
    exec xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp'       taskset -c 28 node "$f85/medir-r6b1.mjs" prova "$perfil" b340a53 "${filtro:-queda}"
    ;;
esac
exit 2
