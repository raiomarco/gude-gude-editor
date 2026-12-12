#!/usr/bin/bash
set -euo pipefail
t=$1
sed 's/lote <= 4/lote <= 6/' "$t/oficial/3d/medir.mjs" > "$t/oficial/3d/seis.mjs"
sed 's@3d/medir.mjs@3d/seis.mjs@' "$t/navegador.sh" > "$t/seis.sh"
for g in cinco seis seis-carga; do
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
    export R6C2_TOMADAS=300 R6C2_LOTE=6 R6C2_LADOS=v27 R6C2_TRATAMENTO=controle
    if [[ $g == cinco ]]; then R6C2_LOTE=5; fi
    if [[ $g == seis-carga ]]; then
      R6C2_TRATAMENTO=carga
      taskset -c 6 python3 "$t/carga-leve.py" &
      tarefa=$!
      limpar() { kill "$tarefa"; wait "$tarefa" || true; }
      trap limpar EXIT
    fi
    bash "$t/seis.sh" "$t" f73 a 0 2 2 "^cima4-queda-2$"
    ' bash "$t" "$g" > "$arquivo.jsonl" 2> "$arquivo.err" || { tail -20 "$arquivo.err" >&2; exit 1; }
  printf '%s OK\n' "$nome"
done
