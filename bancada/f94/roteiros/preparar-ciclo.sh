#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f94-provas
r=$(cd "$(dirname "$0")" && pwd)
mkdir -m 700 -p "$p"
mkdir -p "$p"/{origem,ciclo/r5,tmp,log,src}
cp "$r"/{renderer.mjs,unidade.sh,chromium-scope.sh,validar-rtx.mjs,adaptar-f94.py,rodar-browser.sh} "$p/"
git archive 240b787 bancada | tar -x -C "$p"
git archive 631428a bancada/f90-testar-ciclo/roteiros | tar -x -C "$p/origem"
git archive 445e912 bancada/rtx-f89b-f90/roteiros | tar -x -C "$p/origem"
git archive c31d9cb bancada/otimizado-2.9 | tar -x -C "$p/origem"
f90="$p/origem/bancada/f90-testar-ciclo/roteiros"
rtx="$p/origem/bancada/rtx-f89b-f90/roteiros"
ln -s "$p/bancada" "$p/ciclo/r5/bancada"
cp "$f90"/{adicionar-intervalo-r5.py,adaptar-r5.py} "$p/ciclo/"
python3 -I "$p/ciclo/adicionar-intervalo-r5.py"
python3 -I "$p/ciclo/adaptar-r5.py"
cp "$f90/ciclo-f90.mjs" "$p/bancada/rodada-v2.9/"
python3 -I "$rtx/adaptar-r5-b.py" "$p/bancada/rodada-v2.9/pixels-f90.mjs" "$p/renderer.mjs"
sed -i 's/7097c4f2e8326e740e1c99ba5ccf28b5b45966bc/2723077702a851280c905c05d78fbe16eb3e71b5/; s/conferirRenderer(browser, true)/conferirRenderer(browser, rtx)/' "$p/bancada/rodada-v2.9/pixels-f90.mjs"
bash "$p/origem/bancada/otimizado-2.9/roteiros/preparar.sh" "$p/oficial"
python3 -I "$p/adaptar-f94.py"
node --check "$p/bancada/rodada-v2.9/pixels-f90.mjs"
