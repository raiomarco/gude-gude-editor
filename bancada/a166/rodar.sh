#!/bin/bash
# uso: rodar.sh "<plano>" <arquivo.jsonl>   (retoma sozinho; 5 = jogo ou tela cheia, 6 = hora limite)
export PATH=/opt/homebrew/bin:$PATH
cd "$(dirname "$0")" || exit 1
while true; do
  node lote.mjs "$1" "$2"
  resultado=$?
  echo "$(date -u) saída $resultado"
  [[ $resultado == 4 ]] || exit "$resultado"
done
