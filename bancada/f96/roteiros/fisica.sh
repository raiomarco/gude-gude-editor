#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
cd "$p"
candidata=$1
BASE=base
shift
python3 -I - <<'PY'
import json
from pathlib import Path
for arquivo in sorted(Path("bancada").glob("referencia-a174470*.json")):
    ref = json.loads(arquivo.read_text())
    if isinstance(ref["casos"], list):
        partes = [(str(i), {"casos": [caso]}) for i, caso in enumerate(ref["casos"])]
    else:
        partes = [(f"{pista}-{n}", {"pistas": [pista], "bolinhas": [n], "casos": {f"{pista}/{n}": ref["casos"][f"{pista}/{n}"]}})
                   for pista in ref["pistas"] for n in ref["bolinhas"]]
    for id, mudanca in partes:
        Path(f"phys/{arquivo.stem}-{id}.json").write_text(json.dumps({**ref, **mudanca}))
PY
for lado in "$BASE" "$candidata" "$@"; do
  for parte in phys/*.json; do printf '%s %s\n' "$lado" "$parte"; done
done | xargs -P 8 -n 2 --process-slot-var=F93_CPU bash -c '
  set -e
  raiz=$1
  nome=${raiz##*/}
  taskset -c "$((12 + F93_CPU))" node bancada/conferir.mjs comparar "$raiz" "$2" > "phys/$nome-${2##*/}.log"
' fisica
for lado in "$BASE" "$candidata" "$@"; do
  nome=${lado##*/}
  cat phys/"$nome"-referencia-*.log > "log/fisica-$nome.log"
  awk -v ref="$nome" '/^IGUAL /{n++} /^OK: /{ok++} END {printf "%s %d/44 (%d conferidores)\n", ref, n, ok; exit !(n==44 && ok==44)}' "log/fisica-$nome.log"
done
