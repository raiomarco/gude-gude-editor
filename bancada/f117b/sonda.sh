#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
v=$t/visual
export ALVOS=cores
mkdir -p "$a/dados/sonda"
while read -r serie pista indice tentativas rodada; do
  [[ -n $serie ]] || continue
  nome=$serie-$pista-$indice-$rodada
  if [[ -s $a/dados/sonda/$nome.jsonl.gz ]]; then continue; fi
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
  IFS=- read -r grupo perfil dpr custo worker <<< "$serie"
  echo "$(date -Is) $nome"
  python3 -I "$a/adaptar.py" "$t"
  python3 -I "$a/sonda.py" "$t" "$serie"
  F109_REPETIR=$(gzip -dc "$a/dados/imagem/$serie.jsonl.gz" | jq -ec --arg p "$pista" --argjson i "$indice" --argjson n "$tentativas" '
    select(.tipo=="amostra" and .caso.pista==$p) | {estado:.estadoSHA256,alvo:.quadrosB[$i],indice:$i,inicio:$i,
    repeticoes:$n,imediata:true,cadencia:true,preparar:($i==1),largada:(if $i==1 then .quadrosB[:4] else null end)}')
  export F109_REPETIR
  bash "$t/sonda/r/repintar.sh" "$v" "$grupo" "$perfil" "$dpr" "$custo" "${worker#w}" "^$pista-queda-" > "$t/$nome.jsonl" 2> "$t/$nome.err"
  [[ $(grep -c '"tipo":"repintura"' "$t/$nome.jsonl") == 3 ]]
  gzip -nc "$t/$nome.jsonl" > "$a/dados/sonda/$nome.jsonl.gz"
done < "$a/sondas.txt"
