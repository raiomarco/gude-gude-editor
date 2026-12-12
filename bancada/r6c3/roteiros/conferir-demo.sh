#!/usr/bin/bash
# Reconstitui os dois diretórios com os patches da demo e confere todos os bytes.
set -euo pipefail
t=$1
[[ $t =~ ^/tmp/gude-r6c3-[a-zA-Z0-9-]+$ ]]
p=$t/site/gude-gude-editor
mkdir -p "$t/site"
mkdir "$p"
git archive 1086e21a885a7173e617aee5289fc479e23aef57 | tar -xf - -C "$p"
for grupo in original otimizado; do
  sha=b340a533a79563364de8735aaa85bf66395daf67
  if [[ $grupo == otimizado ]]; then sha=5299be87ce43086fd786c780f135676cb8c8be94; fi
  mkdir "$t/verificar-$grupo"
  git archive "$sha" | tar -xf - -C "$t/verificar-$grupo"
  (cd "$t/verificar-$grupo" && git apply "$p/bancada/gancho-$grupo-v2.95.diff")
  diff -qr "$t/verificar-$grupo" "$p/$grupo"
  echo "$grupo $sha + gancho confirmado"
done
