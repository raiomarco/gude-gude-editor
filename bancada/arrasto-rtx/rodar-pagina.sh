#!/usr/bin/bash
set -euo pipefail
export F42_TEMP=/tmp/gude-f50b-pagina
export F50_PAGINA=30df89f F42_BASE=0741412 F42_N=200
export F42_GESTOS=peca,zoom,gerar
mkdir -p "$F42_TEMP"
for perfil in rtx software; do
  if [[ "$perfil" == software ]]; then export F50_SOFTWARE=1; else unset F50_SOFTWARE || true; fi
  for F49_DPR in 1 2; do
    export F49_DPR
    for F49_CUSTO in 2 9; do
      export F49_CUSTO
      if [[ "$F49_CUSTO" == 2 ]]; then export F42_CASOS=longe,recorte
      else export F42_CASOS=longe,choque; fi
      bancada/arrasto-rtx/roteiro/executar.sh prova "$F42_TEMP/$perfil-$F49_DPR-$F49_CUSTO.jsonl" 30df89f
    done
  done
done
