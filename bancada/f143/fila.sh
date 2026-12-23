#!/bin/bash
# fila.sh <paralelo> <nome:repo:modo:semente:sem-celulas>...  — todos os modos × 57 casos numa fila só, longos primeiro
T=/tmp/gude-f143; par=$1; shift; export T
cd $T/ref
for j in "$@"; do mkdir -p $T/saida/${j%%:*}; done
for c in $(ls -S $T/casos | grep -e d0b95ec-0 -e estresse -e queda) $(ls $T/casos | grep -v -e d0b95ec-0 -e estresse -e queda); do for j in "$@"; do echo "$j:$c"; done; done |
xargs -P$par -n1 bash -c 'IFS=: read nome repo modo sem semc c <<< "$0"; b=$T/saida/$nome/${c%.json}
  F143_MODO=$modo F143_SEMENTE=$sem F143_SEM_CELULAS=$semc F143_CONTAS=$b.contas node --no-warnings bancada/conferir.mjs comparar $T/$repo $T/casos/$c > $b.log 2>&1'
for j in "$@"; do n=${j%%:*}; echo "$n iguais=$(cat $T/saida/$n/*.log | grep -c ^IGUAL) diferentes=$(cat $T/saida/$n/*.log | grep -c ^DIFERENTE) erros=$(grep -L -e ^IGUAL -e ^DIFERENTE $T/saida/$n/*.log | wc -l | tr -d " ")"; done
