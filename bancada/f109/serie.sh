#!/usr/bin/bash
set -euo pipefail
t=$1
export R6C2_MATRIZ_COMPLETA=1 R6C_CONCORRENCIA_F73=2
rodar() {
  local grupo=$1 perfil=$2 w=$3 custo=$4 dpr=$5
  local id=$grupo-$perfil-w$w-$custo-d${dpr//,/}
  if [[ -s dados/$id.jsonl.gz ]]; then return; fi
  until awk '{exit $1>60}' /proc/loadavg; do sleep 15; done
  if [[ ! -e dados/medido ]] && awk '{exit $1>=9}' /proc/loadavg && [[ -e ganho.sh ]]; then bash ganho.sh "$t" || echo 'Aguardar carga'; fi
  export F109=$(cat "$t/w$w.json")
  echo "$(date -Is) $id $(cat /proc/loadavg)"
  local i=0
  while [[ -e "$t/$id.$i.jsonl" ]]; do i=$((i+1)); done
  local log=$t/$id.$i
  if bash "$t/prova/navegador.sh" "$t/prova" "$grupo" "$perfil" "$w" "$custo" "$dpr" > "$log.jsonl" 2>"$log.err" && ! grep -q '"tipo":"erro"' "$log.jsonl"; then
    gzip -1c "$log.jsonl" > "dados/$id.jsonl.gz"
    echo "$(date -Is) $id OK" >> dados/andamento.txt
  else
    tail -c 1200 "$log.err"
    grep '"tipo":"erro"' "$log.jsonl" | cut -c1-350 | head -3 || :
    echo "$(date -Is) $id ERRO" >> dados/andamento.txt
    return 1
  fi
}
for grupo in "${@:2}"; do
 for perfil in a b; do
  for w in 0 1; do
    if [[ $grupo = checkpoints ]]; then rodar "$grupo" "$perfil" "$w" 2 1,2; continue; fi
    for custo in 2 9; do
      if [[ $grupo = r5 ]]; then
        for dpr in 1 2; do rodar "$grupo" "$perfil" "$w" "$custo" "$dpr"; done
      else
        rodar "$grupo" "$perfil" "$w" "$custo" 1,2
      fi
    done
  done
 done
done
