#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
v=$t/visual
export ALVOS=${3:-treze} CANHOES="$t/bancada/pistas-estresse/canhoes-198.json"
cd "$v"
mkdir -p "$a/dados/imagem"
rodar() {
  local grupo=$1 perfil=$2 dpr=$3 custo=$4 worker=$5 filtro=$6
  local nome=$ALVOS-$1-$2-$3-$4-w$5 rc=0
  if [[ -s $a/dados/imagem/$nome.jsonl.gz ]]; then return; fi
  while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 20; done
  echo "$(date -Is) $nome"
  unset R8_RETOMAR
  if [[ -s e/$nome.jsonl ]]; then
    node "$a/retomar.mjs" "e/$nome.jsonl" "$a/dados/interrupcoes"
    cp "e/$nome.jsonl" "$t/$nome.anterior"
    export R8_RETOMAR="$t/$nome.anterior"
  fi
  local roteiro=$grupo
  unset CANHOES_SO
  case $grupo in
    editor) roteiro=r5;;
    canhoes) roteiro=f73; export CANHOES_SO=1 TAMANHOS=1280x720;;
    cortes198) roteiro=cortes; export CANHOES_SO=1;;
  esac
  if [[ $grupo != canhoes ]]; then unset TAMANHOS; fi
  bash r/perfil.sh "$v" "$roteiro" "$perfil" "$dpr" "$custo" "$worker" "$filtro" >> "e/$nome.jsonl" 2>> "$nome.err" || rc=$?
  printf '%s\t%s\t%s\n' "$(date -Is)" "$nome" "$rc" >> e/etapas.tsv
  if ((rc)); then tail -c1600 "$nome.err"; return "$rc"; fi
  local esperado=1
  if [[ $grupo == cortes ]]; then esperado=3; elif [[ $grupo == f73 ]]; then esperado=20; elif [[ $grupo == canhoes ]]; then esperado=2; fi
  [[ $(grep -c '"tipo":"prova"' "e/$nome.jsonl") == "$esperado" ]]
  gzip -nc "e/$nome.jsonl" > "$t/$nome.gz"
  mv "$t/$nome.gz" "$a/dados/imagem/$nome.jsonl.gz"
}
if [[ $ALVOS == gosma ]]; then
  for dpr in 1 2; do
    for perfil in rtx software; do
      for custo in 2 9; do rodar editor "$perfil" "$dpr" "$custo" 0 "^choques/"; done
    done
  done
  rodar canhoes rtx 1 2 1 .
  rodar f73 rtx 1 9 1 .
  for dpr in 1 2; do
    for worker in 0 1; do
      rodar cortes rtx "$dpr" 9 "$worker" queda
      rodar cortes198 rtx "$dpr" 9 "$worker" queda
    done
  done
  exit 0
fi
for dpr in 1 2; do
  for perfil in rtx software; do
    for custo in 2 9; do
      for worker in 0 1; do
        if [[ $worker == 0 ]]; then rodar editor "$perfil" "$dpr" "$custo" 0 "^choques/"; fi
        rodar r5 "$perfil" "$dpr" "$custo" "$worker" '^arena/'
        rodar cortes "$perfil" "$dpr" "$custo" "$worker" queda
        rodar canhoes "$perfil" "$dpr" "$custo" "$worker" .
        rodar cortes198 "$perfil" "$dpr" "$custo" "$worker" queda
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
