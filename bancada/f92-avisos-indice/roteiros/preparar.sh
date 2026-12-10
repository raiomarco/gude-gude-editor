#!/usr/bin/bash
set -euo pipefail
d=${1:?Pasta em /tmp/gude-f92}
r=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$d"/{a,b,c,d}
if [[ ! -e $d/f92 ]]; then ln -s "$(dirname "$r")" "$d/f92"; fi
git archive a174470 | tar -x -C "$d/a"
git archive 706a8ba | tar -x -C "$d/b"
git archive fbe8957 | tar -x -C "$d/c"
git archive bcaaab6 | tar -x -C "$d/d"
git archive 240b7872692e1763e013175a884533d21310967e bancada | tar -x -C "$d"
