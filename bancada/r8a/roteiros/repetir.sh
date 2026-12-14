#!/usr/bin/bash
# Da raiz da bancada, em pasta temporária vazia. Divide só o estresse.
set -euo pipefail
export jogo=${1:?produto} saida=${2:?pasta temporária}
node --input-type=module - "$saida" <<'JS'
import fs from "node:fs";
const ref=JSON.parse(fs.readFileSync("bancada/referencia-d0b95ec-estresse.json"));
for (const [i,c] of ref.casos.entries()) {
  fs.writeFileSync(process.argv[2]+"/"+i+".json",JSON.stringify({...ref,casos:[c]}));
}
JS
comparar() {
  local ref=$1
  node bancada/conferir.mjs comparar "$jogo" "$ref" > "$saida/$(basename "$ref").txt"
}
export -f comparar
printf '%s\n' bancada/referencia-d0b95ec{,-queda,-extra}.json "$saida"/{7,9,1,3,5,0,2,4,6,8}.json \
  bancada/referencia-d0b95ec-{botao-e-porta,v295,v296,v297}.json bancada/desvio-d0b95ec.json |
  xargs -P4 -n1 bash -ec 'comparar "$1"' _
cat "$saida"/*.txt
