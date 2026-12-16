#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t/visual/e"
saida="$t/e/imagens"
mkdir -p "$saida"/{controles,rgba}
cp etapas.tsv "$saida/"
for f in r5-*.jsonl cortes-*.jsonl f73-*.jsonl controles/*.jsonl;do
  [[ -s $f ]] || continue
  gzip -nc "$f" > "$saida/$f.gz"
done
cp -p rgba/* "$saida/rgba/"
python3 -I "$t/r/placar.py" "$saida" "${@:2}" > "$saida/frequencias.tsv"
