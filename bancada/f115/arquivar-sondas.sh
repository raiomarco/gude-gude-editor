#!/usr/bin/bash
set -euo pipefail
t=$1
shift
d=bancada/f115
s=$d/sondas
cp "$d"/{conferir,analise,comparar}.py "$t/"
for lote in "$@"; do
  p=$s/$lote
  mkdir -p "$p/rgba"
  awk -v n="$lote" '$1==n && $3~/^w[01]$/ {print $2, $4}' "$t/$lote.log" > "$p/origem"
  cp "$t/$lote.log" "$p/"
  for f in "$t/visual/e/$lote/"*.jsonl; do
    gzip -nc "$f" > "$p/$(basename "$f").gz"
  done
  for f in "$t/visual/e/$lote/rgba/"{4cff04e3,0af777b5,6544104c,bb364a91,f27314c2,eeaf556e,12a9210c,650238db}*.rgba.gz; do
    if [[ -e $f ]]; then cp "$f" "$p/rgba/"; fi
  done
done
python3 -I "$t/conferir.py" "$s"/*/ > "$t/controles.tsv"
python3 -I "$t/analise.py" "$s"/*/ > "$t/repinturas.tsv"
python3 -I "$t/comparar.py" "$s" '' 2 > "$t/barreiras.tsv"
for arq in controles repinturas barreiras; do gzip -nc "$t/$arq.tsv" > "$s/$arq.tsv.gz"; done
