#!/usr/bin/bash
set -euo pipefail
d=${1:?Pasta em /tmp/gude-f92}
r=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$d"/{f85,f85-preparo,f85-exec}
git archive 66a2cea8c8cb5dd5c6192eeb09e6efdf67768936 bancada/f85-seis-cortes/roteiros | tar -x -C "$d/f85"
git archive e5abb760460eef1a2990faf4bd7aec5377e2394e bancada/f84-queda-tremor/roteiros bancada/f84-queda-tremor/prototipos/revisoes.tsv | tar -x -C "$d/f85-preparo"
bash "$d/f85-preparo/bancada/f84-queda-tremor/roteiros/preparar.sh" "$d/f85-exec"
node "$d/f85/bancada/f85-seis-cortes/roteiros/preparar-camera-f85.mjs" "$d/f85-exec/prova/f81/3d"
python3 -I "$r/adaptar-f85.py" "$d"
git show 9be1e45:bancada/oficial-imagem/fita.patch > "$d/fita.patch"
git show 9be1e45:bancada/desenho-deterministico/quadros.mjs > "$d/quadros.mjs"
patch -s "$d/quadros.mjs" "$d/fita.patch"
