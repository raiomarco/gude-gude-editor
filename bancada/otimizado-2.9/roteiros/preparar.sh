#!/usr/bin/bash
set -euo pipefail
origem=$(cd "$(dirname "$0")" && pwd)
pasta=${1:?Informe uma pasta vazia para a bancada}
mkdir -p "$pasta/3d" "$pasta/iframes"
git archive 240b787 bancada | tar -x -C "$pasta"
for arquivo in camera.mjs chromium.sh instrumentar.mjs medir.mjs pagina.mjs; do
  git show "9b17200:bancada/3d-atlas/$arquivo" > "$pasta/3d/$arquivo"
done
for arquivo in testar.mjs superficies.mjs; do
  git show "f78a16f:bancada/worker-otimizado/pagina-direta/$arquivo" > "$pasta/iframes/$arquivo"
done
patch --quiet -d "$pasta" -p1 < "$origem/bancada-r5b.patch"
cp "$pasta/3d/medir.mjs" "$pasta/3d/medir-paralelo.mjs"
patch --quiet -d "$pasta" -p1 < "$origem/software-paralelo.patch"
for arquivo in unidade.sh bateria.sh chromium.sh resumo.py; do
  cp "$origem/$arquivo" "$pasta/$arquivo"
done
chmod +x "$pasta/chromium.sh" "$pasta/3d/chromium.sh" "$pasta/bancada/rodada-v2.9/navegador.sh"
