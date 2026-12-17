#!/usr/bin/bash
set -euo pipefail
saida=$PWD/bancada/f112/dados
raiz=$(mktemp -d /tmp/gude-f112-ref.XXXXXXXX)
echo "$raiz"
for par in base:d0b95ec produto:77b641cd763054d9796d4d4d4a3e39d770780ab8 bancada295:39535c1; do
  pasta=$raiz/${par%:*}
  mkdir "$pasta"
  git archive "${par#*:}" | tar -xC "$pasta"
done
for item in bandeiras checkpoint; do
  git show --no-ext-diff 5a25273d:bancada/r6b1/roteiros/$item.mjs > "$raiz/$item.mjs"
done
cd "$raiz/bancada295"
for ref in bancada/referencia-d0b95ec*.json bancada/desvio-d0b95ec.json; do
  echo "$ref"
  node bancada/conferir.mjs comparar "$raiz/produto" "$ref" > "$saida/${ref##*/}.log" 2>&1
done
for lado in base produto; do
  status=0
  node bancada/conferir.mjs comparar "$raiz/$lado" bancada/controle-vetor-proprio.json > "$saida/controle-$lado.log" 2>&1 || status=$?
  [[ $status == 1 ]]
done
diff -u "$saida/controle-base.log" "$saida/controle-produto.log"
node "$raiz/checkpoint.mjs" "$raiz" produto > "$saida/checkpoint.jsonl"
