#!/usr/bin/bash
set -euo pipefail
t=$1
node --no-warnings "$2/pistas.mjs" "$t/visual/portal-bumper-v295.json" > "$2/dados/pistas.tsv"
mkdir -p "$t/pistas"
node --no-warnings "$2/codigo.mjs" "$t/pistas" >> "$2/dados/pistas.tsv"
mkdir -p fisica
for v in base direita; do
  rc=0
  node --no-warnings bancada/conferir.mjs comparar "$t/$v" bancada/controle-vetor-proprio.json > "fisica/$v-negativo.log" || rc=$?
  [[ $rc == 1 && $(grep -c ^DIFERENTE "fisica/$v-negativo.log") == 2 ]]
  diff -u fisica/base-negativo.log "fisica/$v-negativo.log"
done
for ref in bancada/desvio-d0b95ec.json bancada/referencia-d0b95ec*.json; do
  for v in direita; do printf '%s %s\n' "$v" "$ref"; done
done | xargs -n2 -P8 bash -ec '
  log=fisica/$1-$(basename "$2" .json).log
  node --no-warnings bancada/conferir.mjs comparar "$PWD/$1" "$2" > "$log"
  echo "$(date -Is) $log OK"
' _
for v in direita; do
  [[ $(grep -h ^IGUAL fisica/"$v"-referencia*.log | wc -l) == 57 ]]
  [[ $(grep -h ^IGUAL fisica/"$v"-desvio*.log | wc -l) == 2 ]]
  cat fisica/"$v"-*.log > "$2/dados/fisica-$v.log"
done
cp fisica/base-negativo.log "$2/dados/"
echo "Física OK"
