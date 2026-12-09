#!/usr/bin/bash
set -euo pipefail
pasta=$(cd "$(dirname "$0")" && pwd)
F73_PARAR_PROVA=1 bash "$pasta/triagem.sh" sombra-precisa
for ideia in matriz rampa sombra-precisa; do
  arq="$pasta/f81/evidencias/triagem-$ideia.jsonl"
  if ! jq -es '
    map(select(.tipo != "ambiente" and .tipo != "repeticao")) |
    length == 4 and all(.[]; .tipo == "revalidacao" and .aberturaIgual and (.rgba | length == 0) and (.fisica | length == 0))
  ' "$arq" > /dev/null; then
    printf '%s %s não avança na imagem\n' "$(date -Is)" "$ideia"
    continue
  fi
  F84_ETIQUETA="$ideia" F84_MODOS=janela F84_FILTRO='^(cima4-queda-dpr1-w1|tudo-caro-queda-dpr2-w1)$' \
    bash "$pasta/desempenho-f84.sh" "$(cat "$pasta/../$ideia.sha")" b
done
