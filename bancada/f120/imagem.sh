#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2 v=$1/visual
export ALVOS=cores
git rev-parse v297/sombras-limite > "$v/cores.sha"
[[ $(git rev-parse v297/sombras-limite^) = $(cat "$v/base.sha") ]]
maquina() {
  printf '%s %s %s\n' "$(date -Is)" "$(cut -d' ' -f1 /proc/loadavg)" "$(awk '/cpu MHz/{if(++n>16 && n<=24)print $4}' /proc/cpuinfo | paste -sd,)"
}
for custo in ${3:-2 9}; do
 for perfil in rtx software; do
  for dpr in 1 2; do
    nome=$perfil-$dpr-$custo-w0
    if [[ -e "$t/$nome.ok" ]]; then
      jq -se --arg sha "$(cat "$v/cores.sha")" '.[0].arvores.cores==$sha and ([.[]|select(.tipo=="prova" and .quadros==29)]|length)==3 and ([.[]|select(.tipo=="bytes" and (.extra|not))]|length)==87' "$t/$nome.jsonl" > /dev/null
      echo "$nome já conferido"
      continue
    fi
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
    echo "$nome"
    maquina
    bash "$v/r/perfil.sh" "$v" cortes "$perfil" "$dpr" "$custo" 0 queda > "$t/$nome.jsonl" 2> "$t/$nome.err" || { tail -c1200 "$t/$nome.err"; exit 1; }
    maquina
    [[ $(grep -c '"tipo":"prova"' "$t/$nome.jsonl") == 3 ]]
    touch "$t/$nome.ok"
  done
 done
done
