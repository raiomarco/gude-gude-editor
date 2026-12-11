#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96-provas
roteiros=$(cd "$(dirname "$0")" && pwd)
mkdir "$p"
mkdir -p "$p"/{log,tmp,phys}
for spec in base:a174470 fina:63ac6c3 otim:ad3970f preload:2112c42 preload-otim:3096e50 grade:c8f44ae grade-fina:83939d1 grade-otim:609548d; do
  pasta=${spec%%:*}
  mkdir "$p/$pasta"
  git archive "${spec#*:}" | tar -x -C "$p/$pasta"
done
git archive 240b787 bancada | tar -x -C "$p"
for nome in "$roteiros"/*; do
  cp "$nome" "$p/"
done
