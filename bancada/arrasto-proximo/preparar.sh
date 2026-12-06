#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?Informe um diretório temporário próprio}"
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$F42_TEMP/f56"
git archive a94e24a bancada/arrasto-encaixes | tar -x --strip-components=2 -C "$F42_TEMP/f56"
"$F42_TEMP/f56/preparar.sh"
patch --batch -d "$F42_TEMP/f49" -p1 < "$aqui/perfil.patch"
patch --batch -d "$F42_TEMP/f50" -p1 < "$aqui/prova.patch"
