#!/usr/bin/bash
set -euo pipefail
pasta=/tmp/gude-f90-prova
lote=${1:?}
shift
"$pasta/medir.sh" "medidas-$lote" --so-ciclos --ciclos 30 "$@" "$pasta/base" "$pasta/candidata"
python "$pasta/sumario.py" > "$pasta/log/resumo-medidas.jsonl"
