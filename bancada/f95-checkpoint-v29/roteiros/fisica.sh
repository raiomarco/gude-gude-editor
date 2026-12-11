#!/bin/bash
set -euo pipefail
mkdir -p refs/partes fisica-partes
python3 - <<'PY'
import json
from pathlib import Path

for arquivo in sorted(Path('refs/bancada').glob('referencia-a174470*.json')):
    ref = json.loads(arquivo.read_text())
    if isinstance(ref['casos'], list):
        partes = [(str(i), {'casos': [caso]}) for i, caso in enumerate(ref['casos'])]
    else:
        partes = [(f'{pista}-{n}', {'pistas': [pista], 'bolinhas': [n], 'casos': {f'{pista}/{n}': ref['casos'][f'{pista}/{n}']}})
                  for pista in ref['pistas'] for n in ref['bolinhas']]
    for id, mudanca in partes:
        Path(f'refs/partes/{arquivo.stem}-{id}.json').write_text(json.dumps({**ref, **mudanca}))
PY
for parte in refs/partes/*.json; do
  printf '%s\n' "$parte"
done | xargs -P 8 -n 1 --process-slot-var=F95_CPU bash -c '
  taskset -c "$((12 + F95_CPU))" node refs/bancada/conferir.mjs comparar fonte/preparar "$1" > "fisica-partes/${1##*/}.log"
' fisica
cat fisica-partes/*.log
awk '/^IGUAL /{n++} /^OK: /{ok++} END {printf "%d/44 (%d conferidores)\n", n, ok; exit !(n==44 && ok==44)}' fisica-partes/*.log
