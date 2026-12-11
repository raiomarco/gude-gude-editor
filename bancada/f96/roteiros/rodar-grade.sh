#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
cd "$p"
etapa=$1
rodar() {
  taskset -c 28 node --expose-gc grade.mjs "$@" >> "log/grade-$etapa.jsonl"
}
for base in base fina otim; do
  case "$base" in
    base) candidata=grade ;;
    *) candidata=grade-$base ;;
  esac
  if [[ $etapa == limite ]]; then
    for n in 32767 32768 32769; do
      rodar "$base" sintetica "$n" 0
      rodar "$candidata" sintetica "$n" 0
    done
  else
    for pista in cima4 tudo-caro; do
      for trio in 0 1 2; do
        if (( trio % 2 == 0 )); then
          ordem=("$base" "$base" "$candidata")
        else
          ordem=("$candidata" "$base" "$base")
        fi
        for lado in "${ordem[@]}"; do
          rodar "$lado" "$pista" "$trio"
        done
      done
    done
  fi
done
