#!/usr/bin/bash
# Quando as três páginas coincidem, a R8c guarda apenas o hash. Se um controle
# posterior variar, recupere os pixels do primeiro trio pelo próprio SHA-256.
set -euo pipefail
cd "$1"
for rodada in 1 2 3; do
  status=0
  python3 -I r/placar.py visual/e > parciais.tsv 2> parciais.log || status=$?
  if (( status != 0 )) && ! grep -q '^EXCLUSIVA ' parciais.log; then cat parciais.log; exit "$status"; fi
  fez=0
  while IFS=$'\t' read -r serie caso indice sha restantes; do
    if [[ $serie == série ]] || compgen -G "visual/e/rgba/$sha-*" >/dev/null; then continue; fi
    prefixo="visual/e/controles/${serie}_${caso//\//-}_${indice}_0"
    if [[ -f $prefixo.jsonl ]]; then continue; fi
    while ! awk '{exit ($1>60)}' /proc/loadavg; do sleep 10; done
    python3 -I r/controles.py "$PWD/visual" "$serie" "$caso" "$indice" 3 0
    fez=1
  done < parciais.tsv
  if (( ! fez )); then break; fi
done
