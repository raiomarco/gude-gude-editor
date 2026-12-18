#!/usr/bin/bash
set -euo pipefail
t=$1
shift
d=bancada/f115/dados
cp bancada/f115/conferir.py "$t/"
for lote in "$@"; do
  p=$d/$lote
  mkdir -p "$p/rgba"
  awk -v n="$lote" '$1==n && $3~/^w[01]$/ {print $2, $4}' "$t/$lote.log" > "$p/origem"
  cp "$t/$lote.log" "$p/"
  for f in "$t/visual/e/$lote/"*.jsonl; do
    gzip -nc "$f" > "$p/$(basename "$f").gz"
  done
  for f in "$t/visual/e/$lote/rgba/"{4cff04e3,0af777b5,6544104c}*.rgba.gz; do
    if [[ -e $f ]]; then cp "$f" "$p/rgba/"; fi
  done
done
python3 -I "$t/conferir.py" "$d"/*/ > "$t/frequencias.tsv"
cp "$t/frequencias.tsv" "$d/"
