#!/usr/bin/bash
set -euo pipefail
raiz=${F87_TMP:?Defina uma pasta temporária em /tmp/gude-f87.}
dir=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$raiz"/{f79,evidencias,bancada-base,base,aa,finalista,roteiros}
cp "$dir/"*.sh "$dir/"*.mjs "$raiz/roteiros/"
git archive origin/spike/f79-perfil-2.9:bancada/f79-perfil-2.9 -- '*.mjs' '*.sh' | tar -x -C "$raiz/f79"
cp -a "$raiz/f79" "$raiz/f79-trace"
node "$raiz/roteiros/preparar-trace.mjs" "$raiz/f79-trace"
cp -a "$raiz/f79-trace" "$raiz/f79-qualificar"
sed -i 's/} else if (arquivo === "teste-worker.js") {/} else if (arquivo === "teste-worker.js" \&\& modo !== "janela") {/; s/} else if (arquivo === "teste-no-worker.js") {/} else if (arquivo === "teste-no-worker.js" \&\& modo !== "janela") {/' "$raiz/f79-qualificar/instrumentar.mjs"
cp -a "$raiz/f79-qualificar" "$raiz/f79-variantes"
node "$raiz/roteiros/preparar-isolamento.mjs" "$raiz"
git archive origin/bancada-2.9 bancada | tar -x -C "$raiz/bancada-base"
for alvo in base aa; do git archive a174470 | tar -x -C "$raiz/$alvo"; done
git archive 1df7bee | tar -x -C "$raiz/finalista"
cp "$dir/node-pares.mjs" "$raiz/"
