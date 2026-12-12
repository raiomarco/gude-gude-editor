#!/usr/bin/bash
set -euo pipefail
cd "${1:?Pasta de trabalho}"
shift
mkdir -p refs/partes logs/partes
python3 <<'PY'
import glob, json, pathlib
for nome in sorted(glob.glob('bancada/referencia-b340a53*.json')):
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
  for lado in "$@"; do echo "$lado $parte"; done
done | xargs -P 8 -n 2 --process-slot-var=F97_CPU bash -c '
  taskset -c "$((12 + F97_CPU))" node bancada/conferir.mjs comparar "$1" "$2" > "logs/partes/$1-${2##*/}.log" || exit 255
' fisica
for lado in "$@"; do
  cat logs/partes/"$lado"-*.log > "logs/fisica-$lado.log"
  cp "logs/fisica-$lado.log" ev/
  awk '/^IGUAL /{n++} /^OK: /{ok++} END {printf "%d/50 (%d conferidores)\n", n, ok; exit !(n==50 && ok==50)}' "logs/fisica-$lado.log"
done
