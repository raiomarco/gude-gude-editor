#!/usr/bin/bash
set -euo pipefail
t=$1
etapa=$2
shift 2
export R6C_TAMANHOS=911x697 R6C2_ISOLAR=1 R6C2_HISTORICO="$t/dados/historico.json"

f73() {
  bash "$t/navegador.sh" "$t" f73 a 0 2 1 '^cima4-normal-1$'
}

case $etapa in
  repro)
    f73 > "$t/dados/repro.jsonl" 2> "$t/dados/repro.err"
    ;;
  concorrencia)
    export R6C2_PREFIXO=1 R6C2_LOTE=2 R6C2_TOMADAS=30
    f73 > "$t/dados/concorrencia.jsonl" 2> "$t/dados/concorrencia.err"
    ;;
  ladrilhos)
    export R6C2_PREFIXO=1 R6C2_LOTE=2 R6C2_TOMADAS=30 R6C2_LADRILHOS=1
    f73 > "$t/dados/ladrilhos.jsonl" 2> "$t/dados/ladrilhos.err"
    ;;
  captura-controle)
    export R6C2_PREFIXO=1 R6C2_LADOS=v27 R6C2_TOMADAS=1 F73_CAPTURAR=0
    f73 > "$t/dados/captura-controle.jsonl" 2> "$t/dados/captura-controle.err"
    ;;
  bissecao)
    export R6C2_PREFIXO=1 R6C2_LOTE=2 R6C2_TOMADAS=${R6C2_TOMADAS:-10}
    export R6C2_LADOS=extra
    falhou=0
    while IFS=$'\t' read -r grupo sha _; do
      if [[ $# -gt 0 && $grupo != "$1" ]]; then continue; fi
      export F73_COMPARAR=$sha
      echo "$(date -Is) $grupo $sha"
      f73 > "$t/dados/var-$grupo.jsonl" 2> "$t/dados/var-$grupo.err" || {
        falhou=1
        echo "Erro na variante $grupo" >&2
        tail -10 "$t/dados/var-$grupo.err" >&2
      }
    done < "$t/dados/variantes.tsv"
    exit "$falhou"
    ;;
  perturbacao)
    export R6C2_PREFIXO=1 R6C2_LADOS=v27 R6C2_LOTE=4 R6C2_TOMADAS=${R6C2_TOMADAS:-300} R6C2_ATE_ALVO=1
    export R6C2_TRATAMENTO=$1
    case $1 in
      carga)
        tarefa=
        trap 'if [[ -n $tarefa ]]; then kill "$tarefa"; wait "$tarefa" || true; fi' EXIT
        taskset -c 6 python3 "$t/carga-leve.py" &
        tarefa=$!
        ;;
      rede40|rede80|preload) ;;
      *) exit 64 ;;
    esac
    f73 > "$t/dados/tempo-$1.jsonl" 2> "$t/dados/tempo-$1.err"
    ;;
  contexto)
    unset R6C2_ISOLAR R6C_TAMANHOS
    export R6C_CONCORRENCIA_F73=2 R6C2_REGISTRAR_CANDIDATA=1
    export F73_INICIO_CASO=${F73_INICIO_CASO:-24} R6C2_CASOS_CONTEXTUAIS=${R6C2_CASOS_CONTEXTUAIS:-2}
    bash "$t/navegador.sh" "$t" f73 a 0 2 1,2 \
      > "$t/dados/contexto.jsonl" 2> "$t/dados/contexto.err"
    ;;
  *) exit 64 ;;
esac
