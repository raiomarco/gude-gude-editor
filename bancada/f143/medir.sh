#!/bin/bash
# medir.sh abrir | passos — 7 trios A/B/A′. "abrir" roda sozinho; "passos" roda uma pista por processo (as 4 grades se alternam dentro dele).
T=/tmp/gude-f143; cd $T
if [ $1 = abrir ]; then
  for i in 1 2 3 4 5 6 7; do for p in cima4 tudo-caro longa; do
    node --no-warnings tempo.mjs ref abrir pr $p 200 sincrona; node --no-warnings tempo.mjs ref abrir final $p 200 adiada; node --no-warnings tempo.mjs ref abrir pr $p 200 sincrona
  done; done > tempo-abrir.jsonl
else
  for p in cima4 tudo-caro longa; do ( for n in 200 1000 2000; do for i in 1 2 3 4 5 6 7; do node --no-warnings tempo.mjs ref passos final $p $n 180; done; done > tempo-passos-$p.jsonl ) & done; wait
fi
