#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
v=$t/visual
export ALVOS="direita"
cd "$v"
mkdir -p "$a/dados/imagem"
rodar() {
  local grupo=$1 perfil=$2 dpr=$3 custo=$4 worker=$5 filtro=$6
  local nome=$1-$2-$3-$4-w$5 rc=0
  if [[ -s $a/dados/imagem/$nome.jsonl.gz ]]; then return; fi
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
  echo "$(date -Is) $nome"
  unset R8_RETOMAR
  if [[ -s e/$nome.jsonl ]]; then
    cp "e/$nome.jsonl" "$t/$nome.anterior"
    export R8_RETOMAR="$t/$nome.anterior"
  fi
  bash r/perfil.sh "$v" "$grupo" "$perfil" "$dpr" "$custo" "$worker" "$filtro" >> "e/$nome.jsonl" 2>> "$nome.err" || rc=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" >> e/etapas.tsv
  if ((rc)); then tail -c1600 "$nome.err"; return "$rc"; fi
  local esperado=26
  if [[ $grupo == cortes ]]; then esperado=5; elif [[ $grupo == f73 ]]; then esperado=40; fi
  [[ $(grep -c '"tipo":"prova"' "e/$nome.jsonl") == "$esperado" ]]
  gzip -nc "e/$nome.jsonl" > "$t/$nome.gz"
  mv "$t/$nome.gz" "$a/dados/imagem/$nome.jsonl.gz"
  flock -x "$t/git.lock" bash "$a/registrar.sh" "$a" "$nome"
}
matriz() {
  local perfil=$1 grupo custo worker dpr
  for grupo in $2; do
    for dpr in 1 2; do
      for custo in 2 9; do
        for worker in 0 1; do
          local filtro=.
          if [[ $grupo = cortes ]]; then filtro=queda; fi
          rodar "$grupo" "$perfil" "$dpr" "$custo" "$worker" "$filtro"
        done
      done
    done
  done
  echo "$perfil concluído $(date -Is)"
}
matriz rtx "r5 cortes f73" &
p1=$!
matriz software "cortes r5 f73" &
p2=$!
rc=0
wait "$p1" || rc=1
wait "$p2" || rc=1
exit "$rc"
