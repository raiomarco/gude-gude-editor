#!/usr/bin/bash
set -euo pipefail
t=$1
shift
rodar() {
  local nome=$1
  shift
  echo "$(date -Is) $nome"
  systemd-run --user --unit="gude-r6c-$nome" --collect --working-directory="$PWD" --setenv=R6C_CONCORRENCIA_F73=2 --wait --pipe \
    bash "$t/carga.sh" "$nome" bash "$t/navegador.sh" "$t" "$@" \
    > "$t/dados/$nome.jsonl" 2> "$t/dados/$nome.err" || {
    codigo=$?
    tail -15 "$t/dados/$nome.err" >&2
    exit "$codigo"
  }
}
for etapa in "$@"; do
  for perfil in a b; do
    case $etapa in
      checkpoints) rodar "$etapa-$perfil" "$etapa" "$perfil"; continue ;;
      fps|tempo-checkpoints|tempo-abertura|tempo-arrasto)
        rodar "$etapa-$perfil" "$etapa" "$perfil" 1
        continue ;;
    esac
    for worker in 0 1; do
      if [[ $etapa == arrasto ]]; then
        rodar "$etapa-$perfil-w$worker" "$etapa" "$perfil" "$worker"
        continue
      fi
      for custo in 2 9; do
        if [[ $etapa == r5 ]]; then
          for dpr in 1 2; do
            rodar "$etapa-$perfil-w$worker-$custo-dpr$dpr" "$etapa" "$perfil" "$worker" "$custo" "$dpr"
          done
        else
          rodar "$etapa-$perfil-w$worker-$custo" "$etapa" "$perfil" "$worker" "$custo"
        fi
      done
    done
  done
done
