#!/usr/bin/bash
set -euo pipefail
t=$1
for p in a b; do
  if grep -qs 'Finished with result: success' "dados/ganho-$p.err"; then continue; fi
  until awk 'NR==1{exit !($1<10)}' /proc/loadavg; do sleep 5 & wait $!; done
  bash unidade.sh "ganho-$p" bash ensaio.sh "$t" "$p" ganho 9
done
