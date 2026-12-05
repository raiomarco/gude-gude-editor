#!/usr/bin/bash
set -euo pipefail
export F42_TEMP=/tmp/gude-f50-cf41
export F42_BASE=0741412 F42_GESTOS=peca F42_N=200
export F42_CASOS=mista,recorte,choque F49_CUSTO=real
mkdir -p "$F42_TEMP"
for F49_DPR in 1 2; do
  export F49_DPR
  bancada/arrasto-rtx/roteiro/executar.sh prova "$F42_TEMP/aa-final-$F49_DPR.jsonl" 0741412
done
