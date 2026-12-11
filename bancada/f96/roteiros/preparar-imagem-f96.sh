#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
mkdir -p "$p"/{cortes,origem,f93}
git archive 66a2cea bancada/f85-seis-cortes/roteiros | tar -x -C "$p/origem"
git archive c31d9cb bancada/otimizado-2.9 | tar -x -C "$p/origem"
git archive 560faeb bancada/f93/roteiros | tar -x -C "$p/f93" --strip-components=3
bash "$p/origem/bancada/f85-seis-cortes/roteiros/preparar.sh" "$p/cortes/f85-exec"
bash "$p/origem/bancada/otimizado-2.9/roteiros/preparar.sh" "$p/oficial"
cp "$p/f93"/{adaptar-integrada.py,adaptar-camera-r5.py,preparar-imagem.py,rodar-imagem.sh,conferir-oficial.py} "$p/"
python3 "$p/adaptar-integrada.py"
python3 "$p/adaptar-camera-r5.py"
python3 "$p/preparar-imagem.py"
python3 "$p/conjunto-cortes.py" "$p/cortes/f85-exec/prova/f81/3d/medir-f85.mjs"
sed 's/gude-f93/gude-f96/g' "$p/f93/f73-concorrencia.py" > "$p/f73-concorrencia.py"
python3 "$p/f73-concorrencia.py"
git show 5093620:bancada/f94/roteiros/cortes-fixture-a4.mjs > "$p/cortes-fixture-a4.mjs"
patch --quiet -d "$p" -p1 < "$p/imagem-f96.patch"
