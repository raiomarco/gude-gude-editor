#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)/f81
sha=$1
a="$pasta/arvore-fisica-$sha"
mkdir -p "$a"
git archive "$sha" | tar -x -C "$a"
printf 'Árvore %s\n' "$(git rev-parse "$sha")"
for arq in conferir.mjs referencia-a174470{,-extra,-estresse,-queda,-botao-e-porta}.json; do
  cmp "$pasta/bancada/$arq" <(git show "origin/bancada-2.9:bancada/$arq")
done
for suf in '' -extra -estresse -queda -botao-e-porta; do
  taskset -c 18 node "$pasta/bancada/conferir.mjs" comparar "$a" "$pasta/bancada/referencia-a174470$suf.json"
done
