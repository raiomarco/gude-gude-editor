#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f90-prova
roteiros=$(cd "$(dirname "$0")" && pwd)
if [[ -e $pasta ]]; then
  printf 'A pasta %s já existe. O preparo precisa de uma pasta nova.\n' "$pasta" >&2
  exit 1
fi
mkdir -m 700 "$pasta"
mkdir "$pasta"/{base,candidata,r5,spike,f85,f85-preparo,f85-exec,log}
cp "$roteiros/"* "$pasta/"
chmod +x "$pasta/"*.sh
git archive a174470 | tar -x -C "$pasta/base"
git archive v29/testar-ciclo | tar -x -C "$pasta/candidata"
git archive 240b787 bancada | tar -x -C "$pasta/r5"
git archive a732c14 bancada/testar-ciclo bancada/pistas-estresse | tar -x -C "$pasta/spike"
git archive 66a2cea bancada/f85-seis-cortes/roteiros | tar -x -C "$pasta/f85"
git archive e5abb76 bancada/f84-queda-tremor/roteiros bancada/f84-queda-tremor/prototipos/revisoes.tsv | tar -x -C "$pasta/f85-preparo"
bash "$pasta/f85-preparo/bancada/f84-queda-tremor/roteiros/preparar.sh" "$pasta/f85-exec"
f85="$pasta/f85/bancada/f85-seis-cortes/roteiros"
prova="$pasta/f85-exec/prova"
node "$f85/preparar-camera-f85.mjs" "$prova/f81/3d"
cp "$f85/prova-extra-f85.sh" "$prova/"
python "$pasta/adicionar-renderer-f85.py"
python "$pasta/adaptar-spike.py"
python "$pasta/adicionar-intervalo-r5.py"
python "$pasta/adaptar-r5.py"
cp "$pasta/ciclo-f90.mjs" "$pasta/r5/bancada/rodada-v2.9/"
