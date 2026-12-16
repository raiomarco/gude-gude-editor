#!/usr/bin/bash
set -euo pipefail
t=$1
cd "$t/visual/e"
saida="$t/e/imagens"
mkdir -p "$saida"/{controles,rgba}
cp etapas.tsv "$saida/"
for f in r5-*.jsonl cortes-*.jsonl f73-*.jsonl controles/*.jsonl;do
  [[ -s $f ]] || continue
  # Durante a matriz, não leia a série que o navegador ainda está escrevendo.
  if [[ ${2:-} == --concluidas ]]; then
    [[ $f != controles/* ]] || continue
    grep -q $'\t'"${f%.jsonl}"$'\t0$' "$saida/etapas.tsv" || continue
  fi
  gzip -nc "$f" > "$saida/$f.gz"
done
cp -p rgba/* "$saida/rgba/"
if [[ ${2:-} == --final ]]; then
  for f in "$t"/e/{arrasto-*,checkpoints-*}.jsonl; do
    gzip -nc "$f" > "$saida/${f##*/}.gz"
  done
  python3 -I "$t/r/conferir-extras.py" "$t/e" > "$saida/checkpoints.tsv"
fi
python3 -I "$t/r/placar.py" "$saida" "${@:2}" > "$saida/frequencias.tsv"
