#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t"
d=$t/aud/bancada/f111
for a in f r5; do
  cp "$d/controles.mjs" "$a/controles-f111.mjs"
  sed 's@./comparar-imagem.mjs@./controles-f111.mjs@' "$a/provar.mjs" > "$a/mais-base.mjs"
  node --check "$a/mais-base.mjs"
done
sed 's@r5/provar.mjs@r5/mais-base.mjs@;s@f/provar.mjs@f/mais-base.mjs@;s@programa=provar@programa=mais-base@' r/perfil.sh > r/base-f111.sh
python3 -I "$d/controles.py" "$t"
