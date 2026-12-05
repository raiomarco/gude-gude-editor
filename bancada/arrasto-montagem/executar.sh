#!/usr/bin/bash
set -euo pipefail
: "${F49_TEMP:?Informe o diretório temporário da F49}"
aqui=$(cd "$(dirname "$0")" && pwd)
export F42_TEMP="$F49_TEMP"
export F42_N=200 F42_GESTOS=peca
mkdir -p "$F49_TEMP/roteiro"
git archive af9fdeb bancada/editor-fraco/{chromium.sh,executar.sh,medir.mjs,pagina.mjs} |
  tar -x --strip-components=2 -C "$F49_TEMP/roteiro"
patch --batch -d "$F49_TEMP/roteiro" -p1 < "$aqui/adaptacao-f42.patch"
exec /usr/bin/bash "$F49_TEMP/roteiro/executar.sh" "$@"
