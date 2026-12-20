#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2 v=$1/visual
f=cc29dde05d0922750536da835bfdc81f0d97ddf5
for arq in navegador.sh porteira.mjs comparar-imagem.mjs repintar.mjs; do
  git show "$f:bancada/f109b/$arq" > "$t/$arq"
done
base=$(git -C /tmp/gude-f117b-base rev-parse HEAD)
cand=$(git -C /tmp/gude-f117b-cand rev-parse HEAD)
[[ $cand = 5ac40eed7f1a52b821cb0caffe66e38663b00f9c && $base = d0b95eca2013a2d4d6f1e82e060cbc415dc1d96b && $(git rev-parse "$cand^") = "$base" ]]
git archive 3210199 bancada/r8c/roteiros | tar -xC "$t"
git archive 4b6a906 bancada/f111 | tar -xC "$t"
if [[ ! -d $v ]]; then
  sed "s@bancada/f111/@$t/bancada/f111/@g" "$t/bancada/f111/preparar.sh" > "$t/preparar.sh"
  bash "$t/preparar.sh" "$v"
  python3 -I "$t/bancada/r8c/roteiros/visual.py" "$v"
  sed -i 's/gude-r8c/gude-f117b/g' "$v/r/perfil.sh"
  node "$t/porteira.mjs" "$v"
  node "$t/repintar.mjs" "$v"
fi
echo "$cand" > "$v/cores.sha"
git merge-tree --write-tree "$cand" 7bf25bc > "$v/cores.worker"
sed -i 's/{perfil,repintar,entradas}/{perfil,repintar}/' "$t/navegador.sh"
bash "$t/navegador.sh" "$t"
