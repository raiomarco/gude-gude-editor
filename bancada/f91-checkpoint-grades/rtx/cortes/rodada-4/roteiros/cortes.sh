#!/usr/bin/bash
set -euo pipefail
d=/tmp/gude-rtx4-test
frente=$1
export TMPDIR="$d" F73_TAMANHOS=1280x720 F73_DPRS=1,2 F73_PARAR_PROVA=1 F73_CPUS=4-11
for lado in ab cd; do
  for custo in 2 9; do
    for worker in 0 1; do
      filtro=queda
      case "$frente/$lado/$worker" in
        f91/ab/0)
          [[ $custo == 9 ]] || continue
          base=a174470; candidata=ff9bc63; filtro="^tudo-caro-queda" ;;
        f91/ab/1) continue ;;
        f91/cd/*) base=fbe8957; candidata=b514e0a ;;
        f92/ab/0) base=a174470; candidata=706a8ba ;;
        f92/ab/1)
          base=5595e947cd1c2eb7aa2efa4fd9114a82eda6085f
          candidata=$(git merge-tree --write-tree "$base" 706a8ba) ;;
        f92/cd/*) base=fbe8957; candidata=bcaaab6 ;;
        *) exit 64 ;;
      esac
      export F92_BASE="$base" F84_CUSTO="$custo" F92_WORKER="$worker"
      export F92_SCOPE="gude-rtx4-$frente-cortes-$lado-$custo-$worker-$$"
      nome="$d/logs/$frente-cortes-rtx-$lado-$custo-$worker"
      taskset -c "$F73_CPUS" xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' taskset -c 28 \
        node "$d/f85-exec/prova/f81/3d/medir-f85.mjs" prova rtx "$candidata" "$filtro" > "$nome.jsonl" 2> "$nome.err"
    done
  done
done
