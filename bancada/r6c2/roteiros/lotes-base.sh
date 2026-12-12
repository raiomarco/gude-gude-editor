#!/usr/bin/bash
set -euo pipefail
t=$1
shift
while systemctl --user is-active --quiet gude-r6c2-fila-ordem.service; do sleep 5; done
for g in "$@"; do
  if grep -q '"id":"v27".*"atingiu":true' "$t/dados"/diag-abertura-*.jsonl; then exit 0; fi
  nome=diag-abertura-base-$g
  arquivo="$t/dados/$nome"
  if [[ -f "$arquivo.err" ]] && rg -q 'Finished with result: success' "$arquivo.err"; then continue; fi
  printf '%s %s\n' "$(date -Is)" "$nome"
  cat /proc/loadavg
  systemd-run --user --unit="gude-r6c2-$nome" --collect --working-directory="$PWD" --wait --pipe \
    bash "$t/carga.sh" "$nome" bash -c '
    set -euo pipefail
    t=$1
    g=$2
    printf "%s\n" 5299be8 > "$t/candidata.sha"
    export R6C2_ISOLAR=1 DIAG_HIST="$t/dados/abertura.json" DIAG_GRUPO="base-$g" R6C_TAMANHOS=1920x1080
    export R6C2_TOMADAS=300 R6C2_LOTE=4 R6C2_LADOS=v27 R6C2_TRATAMENTO=carga
    cpus=4-11
    case $g in
      quatro) export R6C2_TRATAMENTO=controle ;;
      tres) export R6C2_LOTE=3 ;;
      seis-cpus) cpus=4-9 ;;
      quatro-cpus) cpus=4-7 ;;
      oito-alternativos) cpus=16-23 ;;
      preload-carga) export R6C2_TRATAMENTO=preload ;;
      *) exit 64 ;;
    esac
    sed "s/F73_CPUS=4-11/F73_CPUS=$cpus/" "$t/navegador.sh" > "$t/lote.sh"
    if [[ $g != quatro ]]; then
      taskset -c 6 python3 "$t/carga-leve.py" &
      tarefa=$!
      limpar() { kill "$tarefa"; wait "$tarefa" || true; }
      trap limpar EXIT
    fi
    bash "$t/lote.sh" "$t" f73 a 0 2 2 "^cima4-queda-2$"
    ' bash "$t" "$g" > "$arquivo.jsonl" 2> "$arquivo.err" || { tail -20 "$arquivo.err" >&2; exit 1; }
  printf '%s OK\n' "$nome"
done
