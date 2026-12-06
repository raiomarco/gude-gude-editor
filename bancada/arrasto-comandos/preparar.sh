#!/usr/bin/bash
set -euo pipefail
: "${F42_TEMP:?Informe um diretório temporário próprio}"
aqui=$(cd "$(dirname "$0")" && pwd)
mkdir -p "$F42_TEMP/f62"
git archive b364945 bancada/arrasto-camada | tar -x --strip-components=2 -C "$F42_TEMP/f62"
"$F42_TEMP/f62/preparar.sh"
taskset -c 28 node "$aqui/adaptar.mjs" "$F42_TEMP/f50"
