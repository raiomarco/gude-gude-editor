#!/usr/bin/bash
set -euo pipefail
t=$1
mkdir -p fisica
for v in base "${3:-treze}"; do
  rc=0
  node --no-warnings bancada/conferir.mjs comparar "$t/$v" bancada/controle-vetor-proprio.json > "fisica/$v-negativo.log" || rc=$?
  echo "$v controle próprio rc=$rc"
done
for ref in bancada/desvio-d0b95ec.json bancada/referencia-d0b95ec*.json; do
  for v in "${3:-treze}"; do printf '%s %s\n' "$v" "$ref"; done
done | xargs -n2 -P8 bash -ec '
  log=fisica/$1-$(basename "$2" .json).log
  node --no-warnings bancada/conferir.mjs comparar "$PWD/$1" "$2"  > "$log" || grep ^DIFERENTE "$log"
  echo "$(date -Is) $log OK"
' _
for v in "${3:-treze}"; do
  [[ $(grep -h ^IGUAL fisica/"$v"-referencia*.log | wc -l) == 57 ]]
  cat fisica/"$v"-*.log > "$2/dados/fisica-$v.log"
done
cp fisica/base-negativo.log "$2/dados/"
echo "Física OK"
