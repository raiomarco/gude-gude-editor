#!/usr/bin/bash
# Registro local da matriz somente na árvore da auditoria autorizada.
set -euo pipefail
t=$1 a=$2
cd "$a"
[[ $(git branch --show-current) == aud/f109b ]]
[[ $(git rev-parse --show-prefix) == bancada/f109b/ ]]
[[ -z $(git diff --cached --name-only) ]]
rc=0
node conferir.mjs --parcial > "$t/placar.json" || rc=$?
[[ $rc -le 1 ]]
jq -e '.series and .exclusivas' "$t/placar.json" >/dev/null
git add -- dados/imagem/*.jsonl.gz dados/imagem/repinturas/*.jsonl.gz dados/ganho-*.jsonl
if git diff --cached --quiet; then exit 0; fi
contagem=$(jq -r '.series' "$t/placar.json")
trios=$(jq -s 'map(select(.valido))|length' dados/ganho-*.jsonl)
resumo=$(jq -r '"\(.series)/48 séries. Por candidata, \(.totais.f73) comparações F73, 4.512 de cortes e 912 de arena. \(.lotes) lotes de 300 controles. \(.exclusivas|length) ocorrências ainda sem reprodução."' "$t/placar.json")
printf '\n%s · %s %s trios válidos de ganho.\n' "$(date +%d/%m\ %Hh%M)" "$resumo" "$trios" >> RETOMADA.md
git add -- RETOMADA.md
git commit -qm "Registra $contagem séries de imagem e $trios trios de ganho" -- RETOMADA.md dados/imagem dados/ganho-*.jsonl
if [[ -e "$t/publicar-auditoria" ]]; then git push origin aud/f109b; fi
