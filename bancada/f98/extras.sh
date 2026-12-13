#!/usr/bin/bash
set -euo pipefail
t=$1
shift
for serie in "$@"; do
  while read -r nome tam; do
    if grep -qs 'Finished with result: success' "dados/lote-$serie-$nome-$tam.err"; then continue; fi
    bash repetir.sh "$t" "$serie" "$nome" "$tam"
  done < <(python3 -I - "$serie" <<'PY'
import sys,json
for l in open("dados/"+sys.argv[1]+".jsonl"):
    d=json.loads(l)
    if d.get("falta"):
        c=d["caso"]
        print(c["nome"],str(c["w"])+"x"+str(c["h"]))
PY
)
done
