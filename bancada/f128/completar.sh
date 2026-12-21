# Completa os casos que o lançador original pula após reprovar uma pista.
set -euo pipefail
export ALVOS=antes TAMANHOS=1280x720
v=$PWD/visual
for p in software rtx; do for d in 1 2; do for w in 1 0; do for c in 2 9; do
 arq=dados/${PREFIXO:-}$p-$d-$w-$c.jsonl
 for pista in cima4 tudo-caro canhoes-198; do
   if [[ -s $arq ]] && jq -es --arg pista "$pista" 'any(.[];.tipo=="prova" and .caso.pista==$pista)' "$arq" >/dev/null; then continue;fi
   uptime
   while ! awk 'NR==1{exit $1>60}' /proc/loadavg;do sleep 30; uptime;done
   echo "$(date -Is) $arq $pista"
   rc=0
   bash "$v/r/${PROGRAMA:-perfil}.sh" "$v" f73 "$p" "$d" "$c" "$w" "^$pista-normal-" >> "$arq" || rc=$?
   ((rc==0||rc==1))
   jq -es --arg pista "$pista" 'any(.[];.tipo=="prova" and .caso.pista==$pista)' "$arq" >/dev/null
 done
done; done; done; done
