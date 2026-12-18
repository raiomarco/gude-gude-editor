#!/usr/bin/bash
# Na raiz da auditoria. Confere os dados arquivados sem reabrir o navegador.
set -euo pipefail
d=bancada/f115
t=$(mktemp -d /tmp/gude-f115-leitura.XXXXXXXX)
trap 'find "$t" -depth -delete' EXIT
cp "$d"/{analise,comparar,conferir,fontes,alvos}.py "$t/"
git rev-parse cea94e1 | grep -Fx "$(cut -d' ' -f1 "$d/dados/sem/origem")"
for lote in desenho externo; do
  sha=$(bash "$d/hibrido.sh" "$t" "$lote")
  [[ $sha = "$(cut -d' ' -f1 "$d/dados/$lote/origem")" ]]
  [[ $(git diff --name-only cea94e1 "$sha") = "$lote.js" ]]
  [[ $(git rev-parse "$sha:$lote.js") = "$(git rev-parse "d0b95ec:$lote.js")" ]]
done
python3 -I "$t/conferir.py" "$d/dados"/*/ > "$t/frequencias.tsv"
python3 -I "$t/fontes.py" "$d/dados"/{desenho,externo} > "$t/fontes.tsv"
for n in frequencias fontes; do cmp "$t/$n.tsv" "$d/dados/$n.tsv"; done
s=$d/sondas
python3 -I "$t/alvos.py" "$s/busca"
python3 -I "$t/conferir.py" "$s"/*/ > "$t/controles.tsv"
python3 -I "$t/analise.py" "$s"/*/ > "$t/repinturas.tsv"
python3 -I "$t/comparar.py" "$s" '' 2 > "$t/barreiras.tsv"
for n in controles repinturas barreiras; do
  gzip -dc "$s/$n.tsv.gz" > "$t/gravado"
  cmp "$t/$n.tsv" "$t/gravado"
done
awk -F'\t' 'NR>1 && $8<1 {falha=1} END{exit (NR!=1836 || falha)}' "$t/barreiras.tsv"
for f in "$d"/{dados,sondas}/*/rgba/*.rgba.gz; do
  nome=$(basename "$f")
  [[ $(gzip -dc "$f" | sha256sum | cut -d' ' -f1) = "${nome%%-*}" ]]
done
echo 'F115 conferida'
