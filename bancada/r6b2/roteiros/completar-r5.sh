#!/usr/bin/bash
set -euo pipefail
raiz=$1
repo=$2
cd "$repo"
fonte=bancada/r6b2/roteiros/executar-navegador.sh
source "$fonte" "$raiz" "$repo"

for perfil in 2/0 2/1 9/0; do
  IFS=/ read -r custo worker <<< "$perfil"
  nome="r5-software-dpr1-${custo}ms-w$worker"
  if jq -se '[.[] | select(.tipo=="prova" and .nome=="reuso-editor")] | length == 8 and
      all(.[]; (.rgba|length)==0 and (.estados|length)==0)' "$E/$nome.jsonl" >/dev/null; then
    continue
  fi
  selecionar
  if bloqueada reuso-editor; then break; fi
  if ! etapa "$nome" bash "$R/navegador.sh" "$raiz" r5 software 1 "$custo" "$worker"; then
    novas=$(jq -r 'select(.tipo=="prova" and ((.rgba|length)>0 or (.estados|length)>0)) | .nome' "$raiz/$nome.jsonl" | sort -u)
    if [[ -z $novas ]] || jq -se 'any(.[]; .tipo=="erro")' "$raiz/$nome.jsonl" >/dev/null; then exit 1; fi
    while read -r alvo; do bloquear "$alvo"; done <<< "$novas"
  fi
done
