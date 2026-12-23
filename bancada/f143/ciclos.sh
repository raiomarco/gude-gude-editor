#!/bin/bash
# ciclos.sh <paralelo>: 22 pistas × 2 sementes + 4 controles, longas primeiro
T=/tmp/gude-f143; export T; cd $T
{ for p in diagonal-602 diagonal-200 diagonal tudo-caro cima4 longa $(tr ' ' '\n' < pistas.txt | grep -v -e ^diagonal -e ^tudo-caro -e ^cima4 -e ^longa); do for s in 1 2; do echo final:$p:$s; done; done
  for p in cima1 cima3 canhoes-cruzados tudo-caro; do echo mut-zona-c:$p:1; done; } |
xargs -P$1 -n1 bash -c 'IFS=: read repo p s <<< "$0"; node --no-warnings ciclos.mjs ref base $repo $p $s > saida-c/$repo-$p-$s.json 2>&1'
