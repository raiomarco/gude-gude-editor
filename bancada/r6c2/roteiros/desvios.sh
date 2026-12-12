#!/usr/bin/bash
set -euo pipefail
t=$1
caso=$2
grupo=$3
export DIAG_HIST="$t/dados/$caso.json" DIAG_GRUPO=$grupo R6C2_ISOLAR=1
export R6C2_TOMADAS=$4 R6C2_LOTE=$5 R6C2_LADOS=candidata
sha=5299be8
case $grupo in
  chamadas) export DIAG_CHAMADAS=1 ;;
  controles*) export R6C2_LADOS=v27,candidata ;;
  base-*)
    export R6C2_LADOS=v27 R6C2_TRATAMENTO=${grupo#base-}
    if [[ $R6C2_TRATAMENTO == carga ]]; then
      taskset -c 6 python3 "$t/carga-leve.py" &
      tarefa=$!
      trap 'kill "$tarefa"; wait "$tarefa" || true' EXIT
    fi ;;
  *)
    sha=$(awk -v grupo="$grupo" '$1 == grupo {print $2}' "$t/dados/grupos.tsv")
    [[ $sha =~ ^[0-9a-f]{40}$ ]]
    [[ $(git rev-parse "$sha^") == $(git rev-parse 5299be8) ]] ;;
esac
printf '%s\n' "$sha" > "$t/candidata.sha"
case $caso in
  abertura) export R6C_TAMANHOS=1920x1080
    bash "$t/navegador.sh" "$t" f73 a 0 2 2 '^cima4-queda-2$' ;;
  porteira) export R6C_TAMANHOS=320x239
    bash "$t/navegador.sh" "$t" f73 a 1 9 1 '^tudo-caro-queda-1$' ;;
  *) exit 64 ;;
esac
