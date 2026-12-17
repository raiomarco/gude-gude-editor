#!/usr/bin/bash
set -euo pipefail
t=$1
d=bancada/f114/dados
mkdir -p "$d/rgba"
for lado in base opt; do
  if [[ ! -d $t/visual/e/$lado ]]; then continue; fi
  mkdir -p "$d/$lado"
  for f in "$t/visual/e/$lado/"*.jsonl; do
    [[ $(grep -c '"tipo":"controle"' "$f") == 300 ]]
    gzip -cn "$f" > "$d/$lado/$(basename "$f").gz"
  done
  awk 'NF==5 && $1~/^[0-9]+\./ {print "load1", $1; next} {print}' "$t/$lado.log" > "$d/$lado.log"
  if [[ ${2:-} == "$lado" ]]; then break; fi
done
for hash in $(git show 86ca243:bancada/f113/dados/imagens/frequencias.tsv | awk -F '\t' '$5==0 && $7==1 {print $4}'); do
  for f in "$t/visual/e/rgba/$hash"-*.rgba.gz; do
    if test -f "$f"; then cp "$f" "$d/rgba/"; fi
  done
done
cp bancada/f114/conferir.py "$t/arquivo.py"
python3 -I "$t/arquivo.py" "$d" > "$d/frequencias.tsv"
