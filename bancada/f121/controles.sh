#!/usr/bin/bash
set -euo pipefail
for perfil in rtx software; do
  node "$2/repinturas.mjs" "$1" "$2" "$perfil"
done
bash "$2/diagnostico.sh" "$1" "$2"
node "$2/conferir-diagnostico.mjs" > "$2/dados/diagnostico.tsv"
echo "Controles OK"
