#!/usr/bin/bash
set -euo pipefail
t=$1
for g in intacta ordem consultas ordem-consultas; do
  nome=diag-abertura-$g
  arquivo="$t/dados/$nome"
  if [[ -f "$arquivo.err" ]] && rg -q 'Finished with result: success' "$arquivo.err"; then continue; fi
  printf '%s %s\n' "$(date -Is)" "$nome"
  cat /proc/loadavg
  systemd-run --user --unit="gude-r6c2-$nome" --collect --working-directory="$PWD" --wait --pipe \
    bash "$t/carga.sh" "$nome" bash -c '
    set -euo pipefail
    t=$1
    g=$2
    sha=5299be8
    if [[ $g != intacta ]]; then sha=$(grep -P "^$g\t" "$t/dados/ordem.tsv" | cut -f2); fi
    printf "%s\n" "$sha" > "$t/candidata.sha"
    export R6C2_ISOLAR=1 DIAG_HIST="$t/dados/abertura.json" DIAG_GRUPO="$g" R6C_TAMANHOS=1920x1080
    export R6C2_TOMADAS=300 R6C2_LOTE=4 R6C2_LADOS=candidata R6C2_TRATAMENTO=carga
    taskset -c 6 python3 "$t/carga-leve.py" &
    tarefa=$!
    limpar() { kill "$tarefa"; wait "$tarefa" || true; }
    trap limpar EXIT
    bash "$t/navegador.sh" "$t" f73 a 0 2 2 "^cima4-queda-2$"
    ' bash "$t" "$g" > "$arquivo.jsonl" 2> "$arquivo.err" || { tail -20 "$arquivo.err" >&2; exit 1; }
  printf '%s OK\n' "$nome"
done
