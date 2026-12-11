#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
mkdir -p "$p"/{f91,f93,check-node/scripts,check-node/logs}
git archive 8c87ecb bancada/f91-checkpoint-grades/roteiros | tar -x -C "$p/f91" --strip-components=2
git archive 560faeb bancada/f93/roteiros | tar -x -C "$p/f93" --strip-components=3
ln -s "$p/base" "$p/check-node/a"
ln -s "$p/otim" "$p/check-node/c"
ln -s "$p/grade-otim" "$p/check-node/d"
ln -s "$p" "$p/check-node/refs"
cp "$p/f91/roteiros"/{checkpoints.mjs,pistas.mjs,worker.mjs,preparar-worker.mjs,rodar-checkpoints.sh} "$p/check-node/scripts/"
sed -i 's/\[\["a","b",\["e","f"\]\], \["c","d",\["c","d"\]\]/[["c","d",["c","d"]]]/' "$p/check-node/scripts/checkpoints.mjs"
sed -i 's/"c","d","e","f"/"c","d"/' "$p/check-node/scripts/preparar-worker.mjs"
sed -i 's@/tmp/gude-f91-provas@/tmp/gude-f96-provas/check-node@; s/\["fallback",\.\.\.a/\[...a/' "$p/check-node/scripts/rodar-checkpoints.sh"
cp "$p/f93"/{catalogo.mjs,estado-f93.mjs,worker-f93.mjs,recomecar-f93.mjs,recomecar.sh} "$p/"
sed -i 's/gude-f93/gude-f96/g' "$p/recomecar.sh"
sed -i 's|"\./base/|"./otim/|g' "$p/recomecar-f93.mjs" "$p/catalogo.mjs"
