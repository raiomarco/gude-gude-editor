#!/bin/bash
# final.sh <paralelo>: provas do commit final numa fila só (57 casos × modos + ciclos), longos primeiro
T=/tmp/gude-f143; export T; cd $T/ref
modos="f-cheia:cheia:0: f-nunca:nunca:0:tudo $(for s in $(seq 21 40); do echo f$s:sorteio:$s:isolamento; done)"
{ for s in 1 2; do for p in diagonal-602 diagonal-200 diagonal tudo-caro cima4 longa; do echo "C:final:$p:$s"; done; done
  for c in $(ls -S $T/casos | grep -e d0b95ec-0 -e estresse -e queda) $(ls $T/casos | grep -v -e d0b95ec-0 -e estresse -e queda); do
    for j in $modos; do echo "F:$j:$c"; done; done
  for s in 1 2; do for p in $(cat $T/pistas.txt); do case $p in diagonal*|tudo-caro|cima4|longa);; *) echo "C:final:$p:$s";; esac; done; done
  for p in cima1 cima3 canhoes-cruzados tudo-caro; do echo "C:mut-zona-c:$p:1"; done; } |
xargs -P$1 -n1 bash -c 'case $0 in
  C:*) IFS=: read _ repo p s <<< "$0"; node --no-warnings $T/ciclos.mjs $T/ref $T/base $T/$repo $p $s > $T/saida-c/$repo-$p-$s.json 2>&1;;
  F:*) IFS=: read _ nome modo sem semc c <<< "$0"; b=$T/saida/$nome/${c%.json}; mkdir -p $T/saida/$nome
    F143_MODO=$modo F143_SEMENTE=$sem F143_SEM_CELULAS=$semc F143_CONTAS=$b.contas node --no-warnings bancada/conferir.mjs comparar $T/modo-final $T/casos/$c > $b.log 2>&1;; esac'
for j in $modos; do n=${j%%:*}; echo "$n iguais=$(cat $T/saida/$n/*.log | grep -c ^IGUAL) diferentes=$(cat $T/saida/$n/*.log | grep -c ^DIFERENTE) erros=$(grep -L -e ^IGUAL -e ^DIFERENTE $T/saida/$n/*.log | wc -l | tr -d " ")"; done
