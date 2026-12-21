#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
cd "$a"
printf 'arvore\treferencia\tiguais\tdiferentes\n' > dados/fisica.tsv
for v in treze gosma; do
  [[ -s dados/fisica-$v.log ]] || continue
  for f in "$t/fisica/$v"-referencia*.log; do
    nome=${f##*/}; nome=${nome#"$v"-}
    awk -v v="$v" -v ref="${nome%.log}" '/^IGUAL/{a++}/^DIFERENTE/{b++} END{printf "%s\t%s\t%d\t%d\n",v,ref,a,b}' "$f" >> dados/fisica.tsv
  done
done
if [[ -n $(find "$t/visual/e/rgba" -name '*.rgba.gz' -print -quit) ]]; then
  node rgba.mjs "$t/visual/e/rgba"
fi
rc=0
node conferir.mjs > "$t/conferencia.json" || rc=$?
jq -e --argjson rc "$rc" '(.series >= 88) and ((.exclusivas|length>0)==($rc==1))' "$t/conferencia.json"
cp "$t/conferencia.json" dados/
