#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
cd "$a"
node conferir-camada.mjs | cmp - dados/resumo-camada.json
node conferir-diagnostico.mjs | cmp - dados/diagnostico.tsv
rc=0
node conferir.mjs > "$t/verificado.json" || rc=$?
cmp "$t/verificado.json" dados/final.json
[[ $rc == "$(jq 'if (.exclusivas|length)>0 then 1 else 0 end' dados/final.json)" ]]
node exclusivas.mjs | cmp - dados/exclusivas.tsv
jq -e '.series==48 and .totais=={"r5":10304,"cortes":7520,"f73":53440} and .porCaso["arena/ms"].quadros==912' dados/final.json
echo "Acervo validado"
