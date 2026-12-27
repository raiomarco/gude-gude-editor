#!/usr/bin/env bash
set -eu
for lado in "$@"; do
  saida="bancada/a201/dados/referencias-$lado.txt"
  for ref in bancada/referencia-4c7ba5b*.json; do
    echo "$ref" >> "$saida"
    bash bancada/a201/gude-rodar.sh node bancada/conferir.mjs comparar ".gude-a201/$lado" "$ref" >> "$saida"
  done
  test "$(grep -c '^IGUAL' "$saida")" = 64
  echo "$lado 64 iguais"
done
