#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f93-provas
cd "$p"
candidata=$1
for pista in cima4 tudo-caro cima1; do
  for rodada in 0 1 2; do
    if (( rodada % 2 )); then ordem=("$candidata" base); else ordem=(base "$candidata"); fi
    for lado in "${ordem[@]}"; do
      taskset -c 18 node --expose-gc "$p/memoria.mjs" "$lado" "$pista"
    done
  done
done
