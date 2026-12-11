#!/usr/bin/bash
set -euo pipefail
p=/tmp/gude-f96b-provas
roteiros=$(cd "$(dirname "$0")" && pwd)
mkdir "$p"
git archive f20c3ac bancada/f96/roteiros | tar -x -C "$p" --strip-components=3

sed -e 's@gude-f96-provas@gude-f96b-provas@g' -e '/for nome in "\$roteiros"\/\*; do/,$d' \
  -e 's@^mkdir "\$p"@mkdir -p "$p"@' "$p/preparar.sh" > "$p/preparar-grade-f96b.sh"
sed -e 's@gude-f96-provas@gude-f96b-provas@g' -e 's@s/gude-f93/gude-f96/g@s/gude-f93/gude-f96b/g@' \
  "$p/preparar-imagem-f96.sh" > "$p/preparar-imagem-f96b.sh"
bash "$p/preparar-grade-f96b.sh"
bash "$p/preparar-imagem-f96b.sh"

patch -d "$p" -p1 < "$roteiros/f96b.patch"
patch -d "$p" -p1 < "$roteiros/r5-extras.patch"
cp "$roteiros"/{matriz.sh,lancar.sh,rodar-imagem.sh,unidade.sh,grades-apos-cortes.mjs} "$p/"
sed -i "s@gude-f96-provas@gude-f96b-provas@g" "$p/gpu.mjs"
chmod +x "$p"/{lancar,chromium}.sh
