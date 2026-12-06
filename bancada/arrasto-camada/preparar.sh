#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?Informe um diretório temporário vazio}"
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$F42_TEMP/f61"
git archive a88df2f bancada/arrasto-proximo |
  tar -x --strip-components=2 -C "$F42_TEMP/f61"
"$F42_TEMP/f61/preparar.sh"
patch --batch -d "$F42_TEMP/f50" -p1 < "$aqui/roteiro.patch"
