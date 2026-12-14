#!/usr/bin/bash
set -euo pipefail
t=$1
sed -i 's/polling: 20, timeout: 15000/polling: 20, timeout: 60000/' "$t/oficial/bancada/rodada-v2.9/pixels.mjs"
bash matriz.sh "$t" r5 >> "$t/andamento.log" 2>&1
