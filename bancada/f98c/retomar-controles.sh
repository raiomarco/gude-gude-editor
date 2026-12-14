#!/usr/bin/bash
set -euo pipefail
t=$1
# Congele os dois valores antes da espera assíncrona pela compressão.
sed -i '/^    f69.rgbaAbertura =/i\    const camLida={...teste.cam};' "$t/oficial/3d/pagina.mjs"
sed -i 's/rgba: f69.rgbaAbertura, cam: { ...teste.cam }/rgba: f69.rgbaAbertura, cam: camLida/' "$t/oficial/3d/pagina.mjs"
bash repetir.sh "$t" f73-a-w0-2
