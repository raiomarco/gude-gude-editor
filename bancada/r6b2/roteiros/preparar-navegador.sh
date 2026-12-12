#!/usr/bin/bash
set -euo pipefail
T=$1
case "$T" in /tmp/gude-r6b2-*) ;; *) exit 2;; esac
R=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$T/f85"
git archive 6b8e269 bancada/rodada-v2.9 | tar -xf - -C "$T/bancada295"
git archive origin/aud/f85-seis-cortes bancada/f85-seis-cortes/roteiros | tar -xf - -C "$T/f85"
bash "$T/f85/bancada/f85-seis-cortes/roteiros/preparar.sh" "$T/f85"
python3 -I "$R/preparar-imagem.py" "$T"
python3 -I "$R/preparar-avisos.py" "$T"
sed 's/carregar("codificar", "codigo.js")/carregar("reuso-editor", "codigo.js")/'   "$R/../../r6b1/roteiros/codigo.mjs" > "$T/codigo-r6b2.mjs"
