#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
cd "$a"
[[ $(find dados/imagem -maxdepth 1 -name '*.jsonl.gz' | wc -l) == 48 ]]
cp "$t/visual/e/etapas.tsv" "$t/carga-perfis.tsv" dados/
node rgba.mjs "$t/visual/e/rgba"
rc=0
node conferir.mjs > "$t/final.json" || rc=$?
jq -e '.series==48 and .totais=={"r5":912,"cortes":4512,"f73":26720}' "$t/final.json"
[[ $rc == "$(jq 'if (.exclusivas|length)>0 then 1 else 0 end' "$t/final.json")" ]]
node resumir.mjs 2>"$t/faixas.txt" | diff dados/ganho.tsv -
diff dados/faixas.txt "$t/faixas.txt"
bash mesclas.sh | diff dados/mesclas.tsv -
echo "Conferência encerrada"
