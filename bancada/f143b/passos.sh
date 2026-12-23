#!/bin/bash
# passos.sh <tomada 1 a 6> <tudo-caro|cima4>: as 3 quantidades de uma pista, uma por vez (nada em paralelo: é medida de tempo). Grava em $T/dados/passos.jsonl
T=${T:-/tmp/gude-f143b}; [ -n "$2" ] || { echo "uso: passos.sh <tomada> <tudo-caro|cima4>"; exit 2; }
for n in 30 200 1000; do node --no-warnings "$T/passos.mjs" "$T" "$2" $n "$1" >> "$T/dados/passos.jsonl" || exit 1; done
echo "tomada $1 da $2 pronta: $(wc -l < "$T/dados/passos.jsonl") linhas"
