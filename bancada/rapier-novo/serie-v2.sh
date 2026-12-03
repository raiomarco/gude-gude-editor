#!/usr/bin/env bash
set -euo pipefail
destino=${1:?Informe o arquivo JSONL de saída}
raiz=${2:-.}
bancada=$(cd -- "$(dirname -- "$0")" && pwd)
if [[ -n ${3:-} ]]; then
  IFS=, read -ra variantes <<< "$3"
else
  variantes=(original estavel simd deterministic)
fi
matriz=$(mktemp)
trap 'unlink "$matriz"' EXIT
for rodada in 1 2 3; do
  for ((ordem = 0; ordem < ${#variantes[@]}; ordem++)); do
    variante=${variantes[(ordem + rodada - 1) % ${#variantes[@]}]}
    if [[ -f $destino ]] && [[ $(jq -s --arg v "$variante" --argjson r "$rodada" 'map(select(.variante == $v and .rodada == $r)) | length' "$destino") == 8 ]]; then
      continue
    fi
    taskset -c 18 node "$bancada/medir-v2.mjs" "$raiz" cima1,cima2,cima3,cima4 200,1000 60 "$variante" "$rodada" | tee "$matriz"
    [[ $(wc -l < "$matriz") == 8 ]]
    cat "$matriz" >> "$destino"
  done
done
