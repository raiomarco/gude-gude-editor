#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f90-prova
node --check "$pasta/candidata/externo.js"
mkdir -p "$pasta/fisica-dividida"
python - "$pasta" <<'PY'
import json
from pathlib import Path
import sys
raiz = Path(sys.argv[1])
refs = sorted((raiz / "r5/bancada").glob("referencia-a174470*.json"))
for arquivo in refs:
    dados = json.loads(arquivo.read_text())
    def gravar(id, parcial):
        (raiz / "fisica-dividida" / f"{arquivo.stem}-{id}.json").write_text(json.dumps(parcial))
    if isinstance(dados["casos"], list):
        for i, caso in enumerate(dados["casos"]):
            gravar(i, {**dados, "casos": [caso]})
    else:
        for pista in dados["pistas"]:
            for n in dados["bolinhas"]:
                chave = f"{pista}/{n}"
                gravar(f"{pista}-{n}", {**dados, "pistas": [pista], "bolinhas": [n], "casos": {chave: dados["casos"][chave]}})
PY
export F90_FISICA_PASTA="$pasta"
find "$pasta/fisica-dividida" -name '*.json' -print0 | sort -z |   xargs -0 -P 10 -n 1 --process-slot-var=F90_CPU bash -c '
    pasta="$F90_FISICA_PASTA"
    ref="$1"
    taskset -c "$((10 + F90_CPU))" node "$pasta/r5/bancada/conferir.mjs" comparar "$pasta/candidata" "$ref" > "$ref.log"
  ' fisica
cat "$pasta"/fisica-dividida/*.log
awk '/^IGUAL / { n++ } /^OK: / { ok++ } /^DIFERENTE/ { diferente++ } END {
  printf "física: %d/44; conferidores aprovados: %d/44; diferenças: %d\n", n, ok, diferente;
  exit !(n==44 && ok==44 && diferente==0)
}' "$pasta"/fisica-dividida/*.log
