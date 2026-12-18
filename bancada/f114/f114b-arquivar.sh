#!/usr/bin/bash
# Arquiva os lotes completos da F114b em bancada/f114/dados/f114b/.
# Rode na raiz da auditoria. Uso: bash bancada/f114/f114b-arquivar.sh <t> <lote>...
set -euo pipefail
t=$1
shift
d=bancada/f114/dados/f114b
mkdir -p "$d"
for lote in "$@"; do
  mkdir -p "$d/$lote"
  for f in "$t/visual/e/$lote/"*.jsonl; do
    total=$(grep -o '"tipo":"ancora","total":[0-9]*' "$f" | cut -d: -f3)
    [[ $(grep -c '"tipo":"controle"' "$f") == "$total" ]]
    gzip -cn "$f" > "$d/$lote/$(basename "$f").gz"
  done
  # RGBA só dos alvos; as demais variantes ficam identificadas pelo SHA-256 nos JSONL.
  for f in "$t/visual/e/$lote/rgba/"{4cff04e3,0af777b5,6544104c}*.rgba.gz; do
    if test -f "$f"; then mkdir -p "$d/$lote/rgba"; cp "$f" "$d/$lote/rgba/"; fi
  done
done
cp "$t/f114b-piloto.log" "$t/f114b-base.log" "$d/"
python3 -I bancada/f114/f114b-conferir.py tsv bancada/f114/dados/rgba "${@/#/$d/}" > "$d/frequencias.tsv"
