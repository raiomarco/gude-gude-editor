#!/usr/bin/bash
set -euo pipefail
export F42_TEMP=/tmp/gude-f50-cf41 F42_BASE=0741412 F42_GESTOS=peca F42_N=200
export F42_CASOS=recorte F49_DPR=2
for F49_CUSTO in 2 9 real; do
  export F49_CUSTO
  bancada/arrasto-rtx/roteiro/executar.sh prova "$F42_TEMP/aa-investigar-$F49_CUSTO.jsonl" 0741412
done
