#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2 v=$1/visual
export ALVOS=cores
if [[ -n ${F119_ALINHADA:-} ]]; then git rev-parse v297/sombras-recorte > "$v/cores.sha"
else bash "$a/arvore.sh" "$t" "$a" > "$v/cores.sha"; fi
for perfil in rtx software; do
 for dpr in 1 2; do
  for custo in ${5:-2}; do
   for worker in ${3:-0}; do
    nome=$perfil-$dpr-$custo-w$worker
    if [[ -s "$t/$nome.ok" ]]; then continue; fi
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
    echo "$(date -Is) $nome"
    bash "$v/r/perfil.sh" "$v" cortes "$perfil" "$dpr" "$custo" "$worker" "${4:-queda}" > "$t/$nome.jsonl" 2> "$t/$nome.err" || { tail -c1200 "$t/$nome.err"; exit 1; }
    grep -c '"tipo":"prova"' "$t/$nome.jsonl" > "$t/$nome.ok"
   done
  done
 done
done
