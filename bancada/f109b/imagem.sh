#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
v=$t/visual
export ALVOS="recorte canhao pouso quedas"
if [[ ! -s $a/dados/paridade.jsonl ]]; then
  node "$t/paridade.mjs" "$t" paridade > "$t/paridade.jsonl"
  cp "$t/paridade.jsonl" "$a/dados/"
fi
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
  local esperado=4
  if [[ $grupo == cortes ]]; then esperado=12; elif [[ $grupo == f73 ]]; then esperado=80; fi
  [[ $(grep -c '"tipo":"prova"' "e/$nome.jsonl") == "$esperado" ]]
  gzip -nc "e/$nome.jsonl" > "$t/$nome.gz"
  mv "$t/$nome.gz" "$a/dados/imagem/$nome.jsonl.gz"
}
for dpr in 1 2; do
  for perfil in rtx software; do
    for custo in 2 9; do
      for worker in 0 1; do
        rodar r5 "$perfil" "$dpr" "$custo" "$worker" '^arena/'
        rodar cortes "$perfil" "$dpr" "$custo" "$worker" queda
      done
    done
  done
done
for dpr in 1 2; do
  for perfil in rtx software; do
    for custo in 2 9; do
      for worker in 0 1; do
        rodar f73 "$perfil" "$dpr" "$custo" "$worker" .
      done
    done
  done
done
echo "Imagem concluída $(date -Is)"
