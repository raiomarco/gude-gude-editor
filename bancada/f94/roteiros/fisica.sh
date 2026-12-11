#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f94-provas
cd "$p"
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
for ref in a174470 2723077 3764bc8 fbe8957 5962194; do
  for parte in phys/*.json; do printf '%s %s\n' "$ref" "$parte"; done
done | xargs -P 8 -n 2 --process-slot-var=F94_CPU bash -c '
  taskset -c "$((12 + F94_CPU))" node bancada/conferir.mjs comparar "src/$1" "$2" > "phys/$1-${2##*/}.log"
' fisica
for ref in a174470 2723077 3764bc8 fbe8957 5962194; do
  cat phys/"$ref"-*.log > "log/fisica-$ref.log"
  awk -v ref="$ref" '/^IGUAL /{n++} /^OK: /{ok++} END {printf "%s %d/44 (%d conferidores)\n", ref, n, ok; exit !(n==44 && ok==44)}' "log/fisica-$ref.log"
done
