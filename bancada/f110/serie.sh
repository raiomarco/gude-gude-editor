#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t"
export INTEIRA=0 ESPERA=0
case "$2" in
  trio) INTEIRA=1;;
  espera) ESPERA=1;;
  carga) ;;
  ambas) ESPERA=1;;
  *) exit 2;;
esac
export R8_CONTROLES='{"caso":"ciclo/2/maratona","digest":"077596e42d84b944fb8770be2b81afd3234c860929c8185116884fa2195e2528","fim":11,"total":300,"lote":3}'
export REFERENCIA
REFERENCIA=$(jq -cs 'map(select(.caso=="ciclo/2/maratona" and .tipo=="controle"))[0].hashes' bancada/r8b-2/resultados/r5-rtx-1-2-w1.jsonl)
out="e/$2.jsonl"
[[ ! -e $out ]]
if [[ $2 = ambas || $2 = carga ]]; then
  taskset -c 6 python3 -I "$t/aud/bancada/f110/ocupar.py" &
  pid=$!
  trap 'kill "$pid"; wait "$pid" || true' EXIT
fi
bash perfil.sh "$t" r5 rtx 1 2 1 > "$out"
[[ $(jq -s '[.[]|select(.tipo=="controle")]|length' "$out") = 300 ]]
