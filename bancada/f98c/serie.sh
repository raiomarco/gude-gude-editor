#!/usr/bin/bash
set -euo pipefail
t=$1
exec >> "$t/andamento.log" 2>&1
if ! grep -qs 'Finished with result: success' dados/sonda.err; then
  bash unidade.sh sonda bash ensaio.sh "$t" a sonda
fi
bash matriz.sh "$t" f73 checkpoints arrasto cortes r5 || echo 'Conferir matriz'
bash ganhos.sh "$t"
date -Is
