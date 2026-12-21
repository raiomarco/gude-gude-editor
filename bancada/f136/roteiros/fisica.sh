#!/usr/bin/bash
set -euo pipefail

if [[ $# -lt 1 ]]; then
  echo "Uso: fisica.sh <pasta-do-produto> [pasta-saida]" >&2
  exit 2
fi

produto="$(realpath "$1")"
raiz_bancada="$(cd "$(dirname "$0")/../../.." && pwd)"
saida="${2:-$raiz_bancada/bancada/f136/dados}"
mkdir -p "$saida"

cd "$raiz_bancada"

total_ok=0
for ref in bancada/referencia-d0b95ec*.json; do
  nome="${ref##*/}"
  log="$saida/${nome}.log"
  if [[ ! -s "$log" ]] || ! grep -q '^OK: tudo idêntico ao original$' "$log"; then
    node bancada/conferir.mjs comparar "$produto" "$ref" > "$log" 2>&1
  fi
  cat "$log"
  casos=$(grep -c '^IGUAL ' "$log" || true)
  total_ok=$((total_ok + casos))
done

if [[ ! -s "$saida/desvio-d0b95ec.json.log" ]] || ! grep -q '^OK: tudo idêntico ao original$' "$saida/desvio-d0b95ec.json.log"; then
  node bancada/conferir.mjs comparar "$produto" bancada/desvio-d0b95ec.json > "$saida/desvio-d0b95ec.json.log" 2>&1
fi
cat "$saida/desvio-d0b95ec.json.log"

echo "TOTAL_CASOS_FISICA=${total_ok}"
[[ "$total_ok" -eq 57 ]]
