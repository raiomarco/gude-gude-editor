#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?Defina uma pasta temporária da F88}
dir=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$p"/{bancada-base,roteiros,evidencias,base,aa,cache,vetor,combinada,f79,f85,f86,tmp}
cp "$dir/"*.sh "$dir/"*.mjs "$p/roteiros/"
git archive origin/bancada-2.9 bancada | tar -x -C "$p/bancada-base"
for nome in base aa cache vetor combinada; do git archive a174470 | tar -x -C "$p/$nome"; done
cp "$p/roteiros/node-pares.mjs" "$p/"
node "$p/roteiros/preparar-variantes.mjs" "$p"

git archive origin/spike/f79-perfil-2.9:bancada/f79-perfil-2.9 -- '*.mjs' '*.sh' | tar -x -C "$p/f79"
node "$p/roteiros/preparar-navegador.mjs" "$p/f79/instrumentar.mjs"
cp -a "$p/f79" "$p/f79-camera"
sed -i 's@Math.sin(agora / 470 + sim.passos / 29)@Math.sin(sim.passos * (1000 / 60 / 470 + 1 / 29))@' "$p/f79-camera/camera.mjs"
git archive origin/aud/f85-seis-cortes bancada/f85-seis-cortes/roteiros | tar -x -C "$p/f85"
git archive 072c36c:bancada/f86-ponte-fisica/roteiros | tar -x -C "$p/f86"
cp "$p/f86/"{conferir-worker.mjs,conferir-fluxos.mjs,conferir-camera.mjs,fisica.sh} "$p/"
TMPDIR="$p/tmp" bash "$p/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$p"
