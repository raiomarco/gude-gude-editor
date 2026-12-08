#!/usr/bin/bash
set -euo pipefail
roteiros=$(cd "$(dirname "$0")" && pwd)
pasta=${1:?Informe uma pasta vazia em /tmp}
bash "$roteiros/../../f82-arrasto-editor/roteiros/preparar.sh" "$pasta"
sed 's/gude-f82-/gude-f83-/g; s/F82 %s/F83 %s/' "$pasta/f81/unidade-f82.sh" > "$pasta/f81/unidade-f83.sh"
sed 's/gude-f82-/gude-f83-/g; s/F82_MAX_SEC/F83_MAX_SEC/g; s/unidade-f82/unidade-f83/g' \
  "$pasta/lancar.sh" > "$pasta/lancar-f83.sh"
chmod +x "$pasta/lancar-f83.sh" "$pasta/f81/unidade-f83.sh"
cp "$roteiros"/{imagem-f83.sh,desempenho-f83.sh,conferir-f83.mjs,resumir-desempenho.mjs,retestar-f83.sh,confirmar-desempenho.sh,zoom-relogio.sh} "$pasta/"
node "$roteiros/preparar-abertura.mjs" "$pasta/f81"
