set -euo pipefail
t=$1
cd "$t"
mkdir -p e/controles
nome=r5-rtx-1-2-w1
caso=ciclo/2/maratona
export R8_CONTROLES=$(jq -cs --argjson lote "${3:-3}" --arg caso "$caso" 'map(select(.tipo=="controle" and .caso==$caso))[0]|{caso,digest:.estadoSHA256,fim:11,total:300,lote:$lote}' "e/$nome.jsonl")
[[ ! -e "e/controles/$nome-ciclo-${2:-1}.jsonl" ]]
bash r/perfil.sh "$t" r5 rtx 1 2 1 >"e/controles/$nome-ciclo-${2:-1}.jsonl"
