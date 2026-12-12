#!/usr/bin/bash
set -euo pipefail
t=$1
while systemctl --user is-active --quiet gude-r6c2-fila-lotes.service ||
      systemctl --user is-active --quiet gude-r6c2-fila-ordem.service; do sleep 5; done
python3 - "$t" <<'PY'
import json,sys
from pathlib import Path
d=Path(sys.argv[1])/'dados'
hist=json.loads((d/'abertura.json').read_text())
hist['alvo']=hist['ref'][0]
(d/'alvo-referencia.json').write_text(json.dumps(hist))
PY
cat /proc/loadavg
systemd-run --user --unit=gude-r6c2-captura-abertura --collect --working-directory="$PWD" --wait --pipe \
  bash "$t/carga.sh" captura-abertura bash -c '
    t=$1
    printf "%s\n" 5299be8 > "$t/candidata.sha"
    export R6C2_ISOLAR=1 DIAG_HIST="$t/dados/alvo-referencia.json" DIAG_GRUPO=referencia
    export R6C2_TOMADAS=1 R6C2_LOTE=1 R6C2_LADOS=v27 R6C_TAMANHOS=1920x1080
    bash "$t/navegador.sh" "$t" f73 a 0 2 2 "^cima4-queda-2$"
  ' bash "$t" > "$t/dados/captura-abertura.jsonl" 2> "$t/dados/captura-abertura.err"
