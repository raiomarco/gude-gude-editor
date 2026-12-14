#!/bin/bash
set -euo pipefail
a=/tmp/gude-f98b-aux
f=$a/bancada/f98
mkdir -p "$a"
git -C "$(git rev-parse --show-toplevel)" archive f5d626d bancada/f98 | tar -x -C "$a"
sed 's@/tmp/gude-f98/@/tmp/gude-f98b-aux/@g' "$f/preparar.sh" > "$a/preparar.sh"
bash "$a/preparar.sh" "$a/serie"
bash "$f/adaptar.sh" "$a/serie"
sed -i 's/gude-f98-/gude-f98b-/g' "$a/serie/navegador.sh"
