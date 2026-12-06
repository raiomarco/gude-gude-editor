#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?Informe um diretório temporário próprio e vazio}"
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$F42_TEMP"/{f49,f50}
git archive af9fdeb bancada/editor-fraco/{chromium.sh,executar.sh,medir.mjs,pagina.mjs} |
  tar -x --strip-components=2 -C "$F42_TEMP/f49"
git show 33edc71:bancada/arrasto-montagem/adaptacao-f42.patch |
  patch --batch -d "$F42_TEMP/f49" -p1
git archive fe269a5 bancada/arrasto-rtx/roteiro/{chromium.sh,medir.mjs,pagina.mjs} |
  tar -x --strip-components=3 -C "$F42_TEMP/f50"
for roteiro in f49 f50; do
  patch --batch -d "$F42_TEMP/$roteiro" -p1 < "$aqui/adaptacao-$roteiro.patch"
done
git show 33edc71:bancada/arrasto-montagem/resumir.py > "$F42_TEMP/resumir.py"
