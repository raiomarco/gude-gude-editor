#!/usr/bin/bash
set -euo pipefail
t=$PWD
set -- "$PWD" "$PWD"
mkdir -p fisica
for v in base antes; do
  rc=0
  node --no-warnings bancada/conferir.mjs comparar "$t/$v" bancada/controle-vetor-proprio.json > "fisica/$v-negativo.log" || rc=$?
  [[ $rc == 1 && $(grep -c ^DIFERENTE "fisica/$v-negativo.log") == 2 ]]
  diff -u fisica/base-negativo.log "fisica/$v-negativo.log"
done
uptime
while ! awk 'NR==1{exit $1>60}' /proc/loadavg;do sleep 30;uptime;done
for ref in bancada/desvio-d0b95ec.json bancada/referencia-d0b95ec*.json; do
  for v in antes; do printf '%s %s\n' "$v" "$ref"; done
done | xargs -n2 -P8 bash -ec '
  log=fisica/$1-$(basename "$2" .json).log
  node --no-warnings bancada/conferir.mjs comparar "$PWD/$1" "$2" > "$log"
  echo "$(date -Is) $log OK"
' _
for v in antes; do
  [[ $(grep -h ^IGUAL fisica/"$v"-referencia*.log | wc -l) == 57 ]]
  [[ $(grep -h ^IGUAL fisica/"$v"-desvio*.log | wc -l) == 2 ]]
  cat fisica/"$v"-*.log > "$2/dados/fisica-$v.log"
done
cp fisica/base-negativo.log "$2/dados/"
echo "Física OK"
