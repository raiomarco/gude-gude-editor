#!/usr/bin/bash
set -euo pipefail
cd "${1:?Pasta de trabalho}"
mkdir -p refs/partes logs/partes
python3 <<'PY'
import glob, json, pathlib
for nome in sorted(glob.glob('bancada/referencia-a174470*.json')):
    arquivo = pathlib.Path(nome)
    ref = json.loads(arquivo.read_text())
    if isinstance(ref['casos'], list):
        partes = [(str(i), {'casos': [caso]}) for i, caso in enumerate(ref['casos'])]
    else:
        partes = [(f'{pista}-{n}', {'pistas': [pista], 'bolinhas': [n], 'casos': {f'{pista}/{n}': ref['casos'][f'{pista}/{n}']}})
                  for pista in ref['pistas'] for n in ref['bolinhas']]
    for id, mudanca in partes:
        pathlib.Path(f'refs/partes/{arquivo.stem}-{id}.json').write_text(json.dumps({**ref, **mudanca}))
PY
for parte in refs/partes/*.json; do
  printf 'b %s\nd %s\n' "$parte" "$parte"
done | xargs -P 8 -n 2 --process-slot-var=F92_CPU bash -c '
  taskset -c "$((12 + F92_CPU))" node bancada/conferir.mjs comparar "$1" "$2" > "logs/partes/$1-${2##*/}.log" || exit 255
' fisica
for lado in b d; do
  cat logs/partes/"$lado"-*.log > "logs/fisica-$lado.log"
  cp "logs/fisica-$lado.log" f92/evidencias/
  awk '/^IGUAL /{n++} /^OK: /{ok++} END {printf "%d/44 (%d conferidores)\n", n, ok; exit !(n==44 && ok==44)}' "logs/fisica-$lado.log"
done
