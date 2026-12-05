#!/usr/bin/bash
set -euo pipefail
export F42_TEMP="${F42_TEMP:-/tmp/gude-f50-cf41}"
export F42_BASE=0741412 F42_GESTOS=peca F42_N=200
mkdir -p "$F42_TEMP"
for F49_DPR in ${F50_DPRS:-1 2}; do
  export F49_DPR
  for F49_CUSTO in ${F50_CUSTOS:-2 9 real}; do
    export F49_CUSTO
    case "$F49_CUSTO" in
      2) export F42_CASOS=longe,mista,recorte,choque,campo,largura,encontro ;;
      9) export F42_CASOS=longe,mista,choque,encontro ;;
      real) export F42_CASOS=longe,mista,recorte,choque,encontro ;;
    esac
    bancada/arrasto-rtx/roteiro/executar.sh prova "$F42_TEMP/candidatos-$F49_DPR-$F49_CUSTO.jsonl" c346370 18df737
  done
done
