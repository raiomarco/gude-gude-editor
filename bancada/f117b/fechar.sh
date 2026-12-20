#!/usr/bin/bash
set -euo pipefail
t=$1 a=$2
cd "$a"
node rgba.mjs "$t/visual/e/rgba"
rc=0
node conferir.mjs --tabela > dados/frequencias.tsv || rc=$?
node conferir.mjs > dados/final.json || rc=$?
jq -e '.series==16 and .comparacoes==4992' dados/final.json
exit "$rc"
