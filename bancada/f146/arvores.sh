#!/bin/sh
# F146: monta as árvores da prova. uso (na raiz do repo, com git fetch origin feito): sh bancada/f146/arvores.sh <pasta nova>
set -e
D=$1; mkdir -p "$D"; C=${F146_CAND:-origin/v297/biblioteca-uma}
tira() { mkdir "$D/$2"; git archive "$1" | tar -x -C "$D/$2"; }
tira d0b95eca base
tira $C cand
for par in reuso:arrasto-reuso grade:ima-grade; do
  n=${par%%:*}; r=origin/v297/${par#*:}
  tira $r $n
  tira "$(git merge-tree --write-tree $r $C)" $n-cand
done
node bancada/f146/mutantes.mjs "$D/cand" "$D"
