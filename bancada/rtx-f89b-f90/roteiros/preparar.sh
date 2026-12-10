#!/usr/bin/bash
set -euo pipefail
roteiros=$(cd "$(dirname "$0")" && pwd)
pasta=/tmp/gude-rtx-f89b-f90
if [[ $1 == a ]]; then
  mkdir -m 700 -p "$pasta/origem"
  mkdir "$pasta/a"
  origem=bancada/f89b-pr17-a4/roteiros
  git archive e6f7f4b "$origem" | tar -x -C "$pasta/origem"
  sed 's@pasta=/tmp/gude-f89b-provas@pasta=/tmp/gude-rtx-f89b-f90/a@; /^mkdir "\$pasta"$/d' \
    "$pasta/origem/$origem/preparar.sh" > "$pasta/origem/$origem/preparar-rtx.sh"
  bash "$pasta/origem/$origem/preparar-rtx.sh" 6b9c0c9c20068d0d2e88ef1b19021d774e7af05d
  prova="$pasta/a/prova/f81"
  python3 -I "$roteiros/adaptar-r5-a.py" "$prova/bancada/rodada-v2.9/pixels.mjs" "$roteiros/renderer.mjs"
  python3 -I "$roteiros/adaptar-f85.py" "$prova/3d/medir-f85.mjs" "$prova/3d/pagina-f85.mjs" "$roteiros/renderer.mjs"
  node --check "$prova/bancada/rodada-v2.9/pixels.mjs"
  node --check "$prova/3d/medir-f85.mjs"
  node --check "$prova/3d/pagina-f85.mjs"
elif [[ $1 == b ]]; then
  mkdir -m 700 -p "$pasta/origem" "$pasta/b"
  mkdir "$pasta/b/r5"
  origem=bancada/f90-testar-ciclo/roteiros
  git archive 631428a "$origem" | tar -x -C "$pasta/origem"
  git archive 240b787 bancada | tar -x -C "$pasta/b/r5"
  cp "$pasta/origem/$origem/"{adaptar-r5.py,adicionar-intervalo-r5.py} "$pasta/b/"
  python3 -I "$pasta/b/adicionar-intervalo-r5.py"
  python3 -I "$pasta/b/adaptar-r5.py"
  prova="$pasta/b/r5/bancada/rodada-v2.9"
  cp "$pasta/origem/$origem/ciclo-f90.mjs" "$prova/"
  python3 -I "$roteiros/adaptar-r5-b.py" "$prova/pixels-f90.mjs" "$roteiros/renderer.mjs"
  node --check "$prova/pixels-f90.mjs"
else
  exit 2
fi
