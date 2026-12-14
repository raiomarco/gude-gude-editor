#!/usr/bin/bash
set -euo pipefail
t=$1
shift
falhas=0
rodar() {
  local nome=$1
  shift
  if grep -qs 'Finished with result: success' "dados/$nome.err"; then return; fi
  echo "$(date -Is) $nome"
  if ! bash unidade.sh "$nome" env R6C2_MATRIZ_COMPLETA=1 R6C_CONCORRENCIA_F73=3 bash "$t/navegador.sh" "$t" "$@"; then
    echo "Falha $nome"
    tail -10 "dados/$nome.err"
    falhas=1
    if ! grep -q '"falta":\[\w' "dados/$nome.jsonl"; then return 1; fi
  fi
}
for etapa in "$@"; do
 for p in a b; do
  if [[ $etapa == checkpoints ]]; then rodar "$etapa-$p" "$etapa" "$p"; continue; fi
  for w in 1 0; do
   if [[ $etapa == arrasto ]]; then rodar "$etapa-$p-w$w" "$etapa" "$p" "$w"; continue; fi
   for c in 2 9; do
    if [[ $etapa == r5 ]]; then
      for d in 1 2; do rodar "$etapa-$p-w$w-$c-dpr$d" "$etapa" "$p" "$w" "$c" "$d"; done
    else
      rodar "$etapa-$p-w$w-$c" "$etapa" "$p" "$w" "$c"
    fi
   done
  done
 done
done
exit "$falhas"
