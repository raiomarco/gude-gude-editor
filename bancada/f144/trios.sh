#!/bin/bash
# 9 trios A/B/A' (alternando com A'/B/A), processo novo por tomada; 2 pistas por vez, load1 < 50 antes de cada tomada
set -eu
trio() {
  for r in 1 2 3 4 5 6 7 8 9; do
    if [ $((r % 2)) = 1 ]; then ordem="A B A2"; else ordem="A2 B A"; fi
    for x in $ordem; do
      arv=TA; [ $x = B ] && arv=TC
      while awk '$1>=50{exit 0} {exit 1}' /proc/loadavg; do sleep 5; done
      node --expose-gc bancada/f144/tempo.mjs $arv "$1" "$x" | sed "s/^{/{\"trio\":$r,/"
    done
  done > "bancada/f144/dados/tempo-$1.jsonl"
}
(trio tudo-caro) &
(trio cima4; trio cima1) &
wait
trio canhoes-198
