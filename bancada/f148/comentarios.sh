#!/bin/bash
# F148: nas três branches só de comentário, o código sem comentários é idêntico ao do PR. Os três controles têm de dar "igual":false.
# uso: bash bancada/f148/comentarios.sh <pasta das árvores>
set -u
A=$1; D=$(dirname "$0"); T=$(mktemp -d); trap 'rm -r "$T"' EXIT; ruim=0
comparar() { node --expose-internals "$D/sem-comentarios.cjs" "$1" "$2"; }
for x in "miniatura-cache desenho.js" "montagem-editor blocos.js" "preparar-pista fisica.js"; do set -- $x; echo -n "$1: "; comparar "$A/pr-$1/$2" "$A/$1/$2" || ruim=1; done
F="$A/preparar-pista/fisica.js"
sed 's/continue;/break;/' "$F" > "$T/1.js"; sed '0,/ + 1/s// + 2/' "$F" > "$T/2.js"; sed '0,/^  const /s//  \/\/ const /' "$F" > "$T/3.js"
for k in 1 2 3; do echo -n "controle $k: "; comparar "$F" "$T/$k.js" && ruim=1; done
echo "reprovou=$ruim"; exit $ruim
