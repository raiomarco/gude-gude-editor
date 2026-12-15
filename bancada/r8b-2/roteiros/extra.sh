set -euo pipefail
t=$1
cd "$t"
mkdir -p e/controles
python3 -I r/extra.py "$t"
node --check f/controle.mjs
node --check f/pagina-controle.mjs
nome=f73-rtx-2-9-w1
pista=${2:-cima4}
caso=$pista-normal-2-1920x1080
export R8_F73=$(jq -ces --arg caso "$caso" --argjson fim "${3:-3}" --argjson lote "${4:-2}" 'map(select(.tipo=="controle" and .caso.nome==$caso))[0]|select(.estadoSHA256!=null)|{nome:.caso.nome,digest:.estadoSHA256,fim:$fim,total:300,lote:$lote}' "e/$nome.jsonl")
dest="e/controles/$nome-$pista-${5:-1}.jsonl"
[[ ! -e "$dest" && -n "$R8_F73" ]]
TAMANHOS=1920x1080 bash r/perfil.sh "$t" f73 rtx 2 9 1 "^$caso$" >"$dest"
