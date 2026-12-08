#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
sha=${1:?Informe o SHA}
resumo="$pasta/f81/evidencias/reteste-aberturas.jsonl"
[[ -s $resumo ]] || exit 0

bash "$pasta/repetir-aberturas.sh" "$sha" 120
if jq -es 'any(.[]; .varianteRepetida == false)' "$resumo" >/dev/null; then
  bash "$pasta/repetir-aberturas.sh" "$sha" 400
fi
if jq -es 'any(.[]; .varianteRepetida == false)' "$resumo" >/dev/null; then
  bash "$pasta/sondar-abertura.sh" "$sha" 200
fi
