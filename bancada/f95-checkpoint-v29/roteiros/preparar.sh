#!/bin/bash
set -euo pipefail
destino=/tmp/gude-f95-checkpoint
origem=$(cd "$(dirname "$0")" && pwd)
mkdir "$destino"
for item in base:a174470 preparar:a184a0d grade:63ac6c3 otimizada:fbe8957; do
  dir="$destino/fonte/${item%%:*}"
  mkdir -p "$dir"
  git archive "${item#*:}" | tar -x -C "$dir"
done
cp "$origem"/{browser.mjs,chromium.sh,rodar.sh,resumir.py,fisica.sh} "$destino"
for nome in perfil pagina; do
  git show "c7fc845:bancada/f91-checkpoint-grades/rtx/janela/roteiros/$nome.mjs" > "$destino/$nome.mjs"
done
python3 - "$destino/pagina.mjs" <<'PY'
import sys
from pathlib import Path

path = Path(sys.argv[1])
source = path.read_text()
source = source.replace('export async function tempos({amostras, aquecer}) {',
                        'export async function tempos({amostras, aquecer, perfil = false}) {')
source = source.replace('25000);', '120000);')
source = source.replace('const recomeçar = await medir("recomeçar", qual);',
                        'if (perfil) return [bandeira];\n    const recomeçar = await medir("recomeçar", qual);')
path.write_text(source)
PY
mkdir -p "$destino/refs/bancada"
git archive 240b787 bancada/conferir.mjs bancada/pista.mjs bancada/pistas-teste bancada/pistas-estresse bancada/queda \
  bancada/referencia-a174470.json bancada/referencia-a174470-extra.json \
  bancada/referencia-a174470-estresse.json bancada/referencia-a174470-queda.json \
  bancada/referencia-a174470-botao-e-porta.json | tar -x -C "$destino/refs"
