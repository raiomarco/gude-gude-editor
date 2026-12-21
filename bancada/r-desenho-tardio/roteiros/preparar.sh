#!/bin/bash
set -euo pipefail
t=/tmp/gude-rdt
a=$t/f
v=$t/visual
mkdir "$t"
mkdir "$t"/{a,b,ref,f,dados}
cp bancada/r-desenho-tardio/roteiros/* "$t/"
for p in a:d0b95ec b:157c918 ref:39535c1; do
  git archive "${p#*:}" | tar -xC "$t/${p%:*}"
done
git archive 4b6a906 bancada/f111 | tar -xC "$t"
git archive 3210199 bancada/r8c/roteiros | tar -xC "$t"
for i in porteira.mjs comparar-imagem.mjs navegador.sh; do
  git show "cc29dde:bancada/f109b/$i" > "$a/$i"
done
sed '/^for perfil/,$d' "$a/navegador.sh" > "$t/chrome.sh"
sed "s@bancada/f111/@$t/bancada/f111/@g" "$t/bancada/f111/preparar.sh" > "$t/prepare"
bash "$t/prepare" "$v"
source "$t/ajuste"
patch -d "$v" -p1 < "$t/bancada.patch"
git merge-tree --write-tree d0b95ec 7bf25bc > "$v/base.worker"
for id in b1 b2 b3 b4; do
  git rev-parse 157c918 > "$v/$id.sha"
  git merge-tree --write-tree 157c918 7bf25bc > "$v/$id.worker"
done
