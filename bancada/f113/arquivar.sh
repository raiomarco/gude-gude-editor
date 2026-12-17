#!/usr/bin/bash
# Rode após a fila. O placar da R8c recusa ausência de série ou hash exclusivo.
set -euo pipefail
t=$1
cd "$t"
d=$t/aud/bancada/f113/dados
mkdir -p "$d"/{fisica-por-caso,recomecar,pilotos}
python3 -I r/resumir-fisica.py e
cp e/fisica-por-caso/*.log "$d/fisica-por-caso/"
cp e/recomecar/*.jsonl "$d/recomecar/"
cp visual/e/{lista,recuperacao}.jsonl e/
for f in visual/e/piloto-*.jsonl; do gzip -nc "$f" > "$d/pilotos/${f##*/}.gz"; done
python3 -I r/pilotos.py "$d/pilotos" > "$d/pilotos/resumo.txt"
grep '^{' pages.log | jq -c 'if .modo then {modo,original:(.original|{passo,hash}),otimizado:(.otimizado|{passo,hash})} else . end' > e/pages-ensaio.jsonl
cp e/{catalogo,bandeiras,recuos,recuos-sem-pedido,guardas,controle-*}.log e/{lista,recuperacao,pages-ensaio,checkpoint-*,memoria-*}.jsonl e/pages.txt "$d/"
node aud/bancada/f113/resumir-memoria.mjs "$d" > "$d/memoria.tsv"
# Mesmo se houver reprovação, preserve os controles e o código de saída.
rc=0
bash r/arquivar.sh "$t" "${2:---final}" || rc=$?
cp -r e/imagens "$d/"
if [[ ${2:---final} == --final ]]; then
  node aud/bancada/f113/pixels.mjs "$d/imagens" > "$d/pixels.tsv"
fi
exit "$rc"
