#!/usr/bin/bash
set -euo pipefail
raiz=${F88_TMP:?}
for nome in cache vetor combinada; do
  bruto="$raiz/evidencias/ganho-node-triagem-$nome.jsonl"
  jq -c --arg nome "$nome" '.tomadas |= map(select(.nome=="base" or .nome=="aa" or .nome==$nome) | if .nome==$nome then .nome="finalista" else . end)' \
    "$raiz/evidencias/triagem.jsonl" > "$bruto"
  node "$raiz/roteiros/resumir-ganho.mjs" "$bruto" > "$raiz/evidencias/resumo-triagem-$nome.jsonl"
done
