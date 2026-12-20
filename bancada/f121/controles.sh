#!/usr/bin/bash
set -euo pipefail
for perfil in rtx software; do
  node "$2/repinturas.mjs" "$1" "$2" "$perfil"
done
echo "Controles OK"
