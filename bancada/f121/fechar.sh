#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
cd "$a"
[[ $(find dados/imagem -maxdepth 1 -name '*.jsonl.gz' | wc -l) == 48 ]]
cp "$t/visual/e/etapas.tsv" dados/
node rgba.mjs "$t/visual/e/rgba"
rc=0
node conferir.mjs > "$t/final.json" || rc=$?
jq -e '.series==48 and .totais.cortes==7520 and .totais.f73==53440 and .porCaso["arena/ms"].quadros==912' "$t/final.json"
[[ $rc == "$(jq 'if (.exclusivas|length)>0 then 1 else 0 end' "$t/final.json")" ]]
cp "$t/final.json" dados/
rc=0
node conferir-camada.mjs > dados/resumo-camada.json || rc=$?
jq -e '.pares==48 and .comPedras==14' dados/resumo-camada.json
[[ $rc == "$(jq 'if (.diferencas|length)>0 then 1 else 0 end' dados/resumo-camada.json)" ]]
echo "Conferência encerrada"
