#!/usr/bin/bash
set -euo pipefail
p=${F88_TMP:?}
for fase in otimizada-a otimizada-b v29-a v29-b; do
  entrada="$p/evidencias/$fase.jsonl"
  [[ -s $entrada ]] || continue
  node "$p/roteiros/resumir-ganho.mjs" "$entrada" > "$p/evidencias/resumo-$fase.jsonl"
done
