#!/usr/bin/bash
set -euo pipefail
t=$1
export CP31_GRUPO=$2 CP31_HIST="$t/dados/checkpoint31.json" CP31_N=30 CP31_LOTE=1
export CP31_SHA=$(git rev-parse 5299be8)
case $2 in
  controle) ;;
  sem-limpeza)
    CP31_SHA=$(awk '$1=="sem-limpeza" {print $2}' "$t/dados/grupos.tsv")
    export CP31_EXTERNO="$t/externo-sem-limpeza.js"
    git show "$CP31_SHA:externo.js" > "$CP31_EXTERNO" ;;
  carga)
    CP31_SHA=$(git rev-parse b340a53)
    CP31_N=300 CP31_LOTE=3
    taskset -c 6 python3 "$t/carga-leve.py" &
    tarefa=$!
    trap 'kill "$tarefa"; wait "$tarefa" || true' EXIT ;;
  *) exit 64 ;;
esac
bash "$t/navegador31.sh" "$t" checkpoints a 1 2 2 cima1
