#!/bin/bash
# rodadas A B D A2 (ordem girada a cada rodada), uma pista por processo em paralelo
set -eu
rodar() { for r in $(seq "$2"); do
    case $((r % 4)) in 0) o="A B D A2";; 1) o="B A2 A D";; 2) o="A2 D B A";; 3) o="D A A2 B";; esac
    for x in $o; do case $x in A|A2) t=TA;; B) t=TC;; D) t=TD;; esac; node bancada/f144/fria.mjs $t "$1" $x "$r"; done
  done > "bancada/f144/dados/fria-$1.jsonl"; }
for p in tudo-caro cima4 canhoes-198 cima1; do rodar $p "${1:-30}" & done; wait
