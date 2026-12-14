#!/bin/bash
# Verifica os resultados da repetição contra as saídas publicadas na R7a.
set -euo pipefail
e=${1:?pasta dos resultados}
for arq in codigos ligacao-pr ligacao-codificar; do
  git show "0a4c624:bancada/r7a/evidencias/$arq.jsonl" | cmp - "$e/$arq.jsonl"
  echo "$arq coincide com a R7a"
done
# A ordem de expansão dos sete arquivos varia com a localidade.
export LC_ALL=C
git show 0a4c624:bancada/r7a/evidencias/v296-aa.txt | sort | cmp - <(sed '/^bancada\//d' "$e/fisica.txt" | sort)
echo "As sete séries de física coincidem com a R7a"
