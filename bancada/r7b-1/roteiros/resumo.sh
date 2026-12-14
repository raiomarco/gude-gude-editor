#!/usr/bin/bash
set -euo pipefail
t=$1
python3 -I "$t/r/verificar.py" "$t/e" > "$t/e/verificacao.json"
python3 -I "$t/r/tempos.py" "$t/e" > "$t/e/ganho.tsv"
