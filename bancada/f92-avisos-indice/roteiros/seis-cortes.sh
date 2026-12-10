#!/usr/bin/bash
set -euo pipefail
d=${1:?Pasta em /tmp/gude-f92}
lado=${2:?ab ou cd}
custo=${3:?2 ou 9 ms}
worker=${4:?0 ou 1}
[[ $lado == ab || $lado == cd ]]
[[ $custo == 2 || $custo == 9 ]]
[[ $worker == 0 || $worker == 1 ]]
export TMPDIR="$d" F73_TAMANHOS=1280x720 F73_DPRS=1,2 F73_PARAR_PROVA=1
export F92_CHROMIUM="${F92_CHROMIUM:-$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell}"
if [[ $lado == ab ]]; then
  export F92_BASE=a174470
  candidata=706a8ba
  if [[ $worker == 1 ]]; then
    # A4 removeu a operação de corte do Worker. Nesta fatia usamos o Worker anterior, nas duas árvores.
    export F92_BASE=5595e947cd1c2eb7aa2efa4fd9114a82eda6085f
    candidata=$(git merge-tree --write-tree "$F92_BASE" "$candidata")
  fi
else
  export F92_BASE=fbe8957
  candidata=bcaaab6
fi
export F84_CUSTO="$custo" F92_WORKER="$worker" F92_SCOPE="gude-f92-shell-$lado-$custo-$worker-$$"
taskset -c 28 node "$d/f85-exec/prova/f81/3d/medir-f85.mjs" prova b "$candidata" queda \
  > "$d/f92/evidencias/seis-$lado-$custo-$worker.jsonl"
