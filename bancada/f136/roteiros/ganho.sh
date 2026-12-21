#!/usr/bin/bash
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "Uso: ganho.sh <pasta-base-A> <pasta-alvo-B> [arquivo-saida.jsonl]" >&2
  exit 2
fi

base="$(realpath "$1")"
alvo="$(realpath "$2")"
raiz_bancada="$(cd "$(dirname "$0")/../../.." && pwd)"
saida="${3:-$raiz_bancada/bancada/f136/dados/ganho.jsonl}"
mkdir -p "$(dirname "$saida")"

xvfb-run -a -s '-screen 0 2800x1800x24 -nolisten tcp' \
  node "$raiz_bancada/bancada/f136/roteiros/medir-ganho.mjs" "$base" "$alvo" > "$saida"
