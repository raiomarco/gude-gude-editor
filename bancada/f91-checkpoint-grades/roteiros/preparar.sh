#!/usr/bin/bash
set -euo pipefail
destino=/tmp/gude-f91-provas
origem=$(cd "$(dirname "$0")" && pwd)
mkdir "$destino"
mkdir "$destino"/{a,b,c,d,e,f,refs,scripts,logs,f85,f85-preparo,f85-exec}
cp "$origem/"* "$destino/scripts/"
git archive a174470 | tar -x -C "$destino/a"
git archive v29/checkpoint-grades | tar -x -C "$destino/b"
git archive fbe8957 | tar -x -C "$destino/c"
git archive fix/otimizado-checkpoint-grades | tar -x -C "$destino/d"
for lado in e f; do
  git archive 6b9c0c9 | tar -x -C "$destino/$lado"
done
cp "$destino/b/fisica.js" "$destino/f/fisica.js"
git archive 240b787 bancada | tar -x -C "$destino/refs"
git archive 66a2cea8c8cb5dd5c6192eeb09e6efdf67768936 bancada/f85-seis-cortes/roteiros | tar -x -C "$destino/f85"
git archive e5abb760460eef1a2990faf4bd7aec5377e2394e bancada/f84-queda-tremor/roteiros bancada/f84-queda-tremor/prototipos/revisoes.tsv | tar -x -C "$destino/f85-preparo"
bash "$destino/f85-preparo/bancada/f84-queda-tremor/roteiros/preparar.sh" "$destino/f85-exec"
node "$destino/f85/bancada/f85-seis-cortes/roteiros/preparar-camera-f85.mjs" "$destino/f85-exec/prova/f81/3d"
python3 "$destino/scripts/adaptar-f85.py"
node "$destino/scripts/pistas.mjs" | tee "$destino/logs/pistas.jsonl"
node "$destino/scripts/preparar-worker.mjs"
