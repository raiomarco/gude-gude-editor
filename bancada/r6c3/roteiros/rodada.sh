#!/usr/bin/bash
set -euo pipefail
t=$1
grupo=$2
export R6C2_ISOLAR=1 DIAG_HIST="$t/dados/abertura.json" DIAG_GRUPO="$grupo" R6C_TAMANHOS=1920x1080
export R6C2_TOMADAS=300 R6C2_LOTE=4 R6C2_LADOS=v27 R6C2_TRATAMENTO=carga
case "$grupo" in
  candidata) export R6C2_LADOS=candidata ;;
  tempos) export R6C2_TOMADAS=40 R6C2_LADOS=v27,candidata ;;
  atlas) export R6C2_TOMADAS=1 R6C2_LOTE=1 R6C2_LADOS=candidata ;;
  meia|inteira|dobro|canvas|timeout) export R6C3_PARAMETROS="$t/dados/parametros.json" ;;
  *) exit 64 ;;
esac
if [[ -n ${R6C3_PARAMETROS:-} ]] && grep -qs '"atingiu":true' "$t"/dados/{inteira,meia,dobro,canvas,timeout}.jsonl; then
  echo 'Alvo já encontrado na base, grupo dispensado.' >&2
  exit 0
fi
taskset -c 6 python3 -I "$t/carga-leve.py" &
tarefa=$!
limpar() { kill "$tarefa"; wait "$tarefa" || true; }
trap limpar EXIT
bash "$t/navegador.sh" "$t" f73 a 0 2 2 '^cima4-queda-2$'
