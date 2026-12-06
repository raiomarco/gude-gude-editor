#!/usr/bin/bash
set -euo pipefail
export F64_PISTAS=cima4
for caso in simples-2-9 3d-1-2 3d-2-2; do
  IFS=- read -r F64_MODOS F64_DPRS F64_CUSTOS <<< "$caso"
  export F64_MODOS F64_DPRS F64_CUSTOS
  bancada/abrir-rtx/executar.sh rgba rtx /tmp/gude-f65b-prova \
    v27 v27 v27 v27 v27 v27 v27 v27 v27 v27 \
    > "bancada/abrir-rtx/evidencias-2/extra-$caso.jsonl" \
    2> "bancada/abrir-rtx/evidencias-2/extra-$caso.log"
done
