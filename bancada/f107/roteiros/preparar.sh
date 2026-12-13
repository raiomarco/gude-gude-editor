#!/usr/bin/bash
set -euo pipefail
t=$1
mkdir -p "$t"/{bancada295,refs,f85,tmp}
git archive 6b8e269 bancada | tar xf - -C "$t/bancada295"
for pair in r6b3:e4d1667 r6b2:8f2ebea r6b1:5a25273 f100:66f5c17 f106:1a8c9eb f99a:4c1067b; do
  git archive "${pair#*:}" "bancada/${pair%:*}/roteiros" | tar xf - -C "$t/refs"
done
git archive 66a2cea bancada/f85-seis-cortes/roteiros | tar xf - -C "$t/f85"
bash "$t/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$t/f85"
python3 -I "$t/refs/bancada/r6b2/roteiros/preparar-imagem.py" "$t"
python3 -I "$t/refs/bancada/f100/roteiros/preparar-imagem.py" "$t"
node --no-warnings "$t/refs/bancada/f100/roteiros/gerar-pista-v295.mjs" "$t"
python3 -I "$t/roteiros/adaptar.py" "$t"
