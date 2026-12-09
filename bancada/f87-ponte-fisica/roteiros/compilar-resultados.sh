#!/usr/bin/bash
set -euo pipefail
raiz=${F87_TMP:?}
e="$raiz/evidencias"
calc="$raiz/roteiros/resumir-ganho.mjs"
for nome in pares-rtx otimizada-rtx-worker otimizada-software v29-a v29-b ganho-node-v29 reteste-software; do
  if [[ -s $e/$nome.jsonl ]]; then
    node "$calc" "$e/$nome.jsonl" > "$e/resumo-$nome.jsonl"
  fi
done
if [[ -s $e/reteste-software.jsonl ]]; then
  jq -c 'select(.tipo=="tomada" and (.caso.nome|startswith("cima4")))' "$e/otimizada-software.jsonl" > "$e/maratona-software-8.jsonl"
  jq -c 'select(.tipo=="tomada") | .par += 4' "$e/reteste-software.jsonl" >> "$e/maratona-software-8.jsonl"
  node "$calc" "$e/maratona-software-8.jsonl" > "$e/resumo-maratona-software-8.jsonl"
  comum="$raiz/roteiros/janela-comum.mjs"
  for worker in w0 w1; do
    node "$comum" "$e/maratona-software-8.jsonl" "cima4-normal-dpr1-$worker" > "$e/maratona-software-comum-$worker.jsonl"
    node "$calc" "$e/maratona-software-comum-$worker.jsonl" > "$e/resumo-maratona-software-comum-$worker.jsonl"
  done
fi
if [[ -s $e/isolamento-software.jsonl ]]; then
  node "$raiz/roteiros/janela-comum.mjs" "$e/isolamento-software.jsonl" cima4-normal-dpr1-w0 > "$e/isolamento-comum.jsonl"
  for origem in software comum; do
    for id in candidata leituras motor; do
      nome="isolamento-$origem-$id"
      jq -c --arg id "$id" 'select(.tipo=="tomada" and (.id=="base" or .id=="aa" or .id==$id)) |
        if .id==$id then .id="candidata" else . end' "$e/isolamento-$origem.jsonl" > "$e/$nome.jsonl"
      node "$calc" "$e/$nome.jsonl" > "$e/resumo-$nome.jsonl"
    done
  done
fi
