#!/usr/bin/bash
set -euo pipefail

aqui=$(cd "$(dirname "$0")" && pwd)
repo=$(git -C "$aqui" rev-parse --show-toplevel)
mkdir -p "${1:?Informe uma pasta nova para a bancada temporária}"
destino=$(realpath "$1")

git -C "$repo" archive 41e9cb2 bancada/worker-v27/executar.sh bancada/worker-v27/chromium.sh bancada/worker-v27/medir.mjs |
  tar -x --strip-components=2 -C "$destino"
git -C "$repo" show 57958d7:bancada/worker-rtx/pagina.mjs > "$destino/pagina.mjs"
patch -s -d "$destino" -p1 < "$aqui/f52.patch"
cp "$aqui/sonda.mjs" "$destino/sonda.mjs"
