#!/usr/bin/bash
# Precisa das árvores extraídas por sondas.sh. Não cria commits.
set -euo pipefail
b=${1:?diretório absoluto da subpasta bancada}
t=${2:?diretório usado por sondas.sh}
for f in checkpoint.mjs bandeiras.mjs; do git show a84e84f:bancada/r7b-1/roteiros/$f > "$t/$f"; done
mkdir "$t/ref"
ln -s "$b" "$t/ref/bancada"
ln -s v297 "$t/base"
for par in 8:54fe1ca 9:4071e32; do
  tree=$(git merge-tree --write-tree d0b95ec "${par#*:}")
  mkdir "$t/${par%:*}"
  git archive "$tree" | tar -xC "$t/${par%:*}"
done
cd "$t"
cp -r v297 89
git merge-file -p 8/fisica.js v297/fisica.js 9/fisica.js > 89/fisica.js
for jogo in v296 corrigida 8 9 89; do
  echo "=== $jogo"
  sha256sum "$jogo/fisica.js"
  node checkpoint.mjs "$t" "$jogo"
  case $jogo in
    8|9|89)
      for ref in "$b"/referencia-d0b95ec-v29{5,6,7}.json "$b/desvio-d0b95ec.json"; do
        node "$b/conferir.mjs" comparar "$jogo" "$ref"
      done
      sed -i 's/sim.batalha.empurrar(b, v0 || velocidadeEm(b.corpo, leitura))/sim.batalha.empurrar(b, b.corpo.linvel())/' "$jogo/fisica.js"
      echo "=== $jogo com linvel próprio"
      node "$b/conferir.mjs" comparar "$jogo" "$b/referencia-d4de034-v296.json"
      node "$b/conferir.mjs" comparar "$jogo" v296.json
      ;;
  esac
done
