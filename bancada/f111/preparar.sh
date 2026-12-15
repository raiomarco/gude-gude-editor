#!/usr/bin/bash
set -euo pipefail
t=${1:?pasta absoluta vazia}
mkdir -p "$t/r"
git archive ed15733 bancada/r8b-2/roteiros | tar x -C "$t/r" --strip-components=3
git show ddead52:bancada/r8b-1/roteiros/montagem.mjs > "$t/r/montagem.mjs"
sed -i 's/gude-r8b2/gude-f111/g;s/R8b-2 /F111 /g' "$t/r/"{carga,lancar,perfil}.sh
sed -i 's/c74bdf8/389067e/;s/dba0472/7bf25bc/' "$t/r/arvores.sh"
sed -i '/^ln -s .*roteiros/d' "$t/r/montar.sh"
sed -i 's/13 14 17 trio/17 trio/' "$t/r/completar.sh"
sed -i '/^ganho() {/,/^}/d; /^ *ganho$/d; 2a export ALVOS=trio' "$t/r/serie.sh"
cp bancada/f111/inicial.sh "$t/r/"
bash "$t/r/montar.sh" "$t"
cp bancada/f111/dirigida.sh "$t/r/"
sed 's@r5/provar.mjs@r5/dirigida.mjs@' "$t/r/perfil.sh" > "$t/r/dirigir.sh"
python3 -I bancada/f111/imagens.py "$t"
for pasta in f r5; do
  node --check "$t/$pasta/provar.mjs"
  node --check "$t/$pasta/comparar-imagem.mjs"
done
python3 -I bancada/f111/dirigir.py "$t"
node --check "$t/r5/dirigida.mjs"
node --check "$t/r5/recuperacao.mjs"
cp bancada/f111/controles.sh "$t/r/"
