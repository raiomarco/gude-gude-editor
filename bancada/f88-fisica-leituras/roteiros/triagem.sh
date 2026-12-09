#!/usr/bin/bash
set -euo pipefail
raiz=${F88_TMP:?}
cd "$raiz"
for nome in aa cache vetor combinada; do cmp base/rapier2d-compat-0.14.0.es.js "$nome/rapier2d-compat-0.14.0.es.js"; done
sha256sum base/rapier2d-compat-0.14.0.es.js > evidencias/wasm-origem.sha256
for par in 1 2 3; do
  for pista in cima4 tudo-caro; do
    taskset -c 18 node node-pares.mjs "$pista" 15 "$par" base cache vetor combinada aa >> evidencias/triagem.jsonl
  done
done
