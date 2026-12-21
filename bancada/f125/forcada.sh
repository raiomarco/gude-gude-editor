#!/bin/bash
# O conferidor chama a API da física diretamente. Injeta a opção do editor e
# interrompe depois da primeira linha para exigir a conclusão síncrona.
set -euo pipefail
t=$1
mkdir -p "$t/forcada" "$t/forcados"
cp "$t/dez/"*.js "$t/forcada/"
mv "$t/forcada/fisica.js" "$t/forcada/real.js"
cat > "$t/forcada/fisica.js" <<'JS'
export * from "./real.js";
import { criarSimulacao as criar } from "./real.js";
export function criarSimulacao(r,p,o) {
  const sim=criar(r,p,{...o,adiarCelulas:true});
  sim.completarCelulas?.(()=>true);
  return sim;
}
JS
cd "$t/ref"
mkdir -p "$t/casos"
node --input-type=module - "$t/casos" bancada/referencia-d0b95ec*.json <<'JS'
import {readFileSync,writeFileSync} from "node:fs";
const [dir,...arquivos]=process.argv.slice(2);
for(const arq of arquivos){
  const r=JSON.parse(readFileSync(arq));
  const partes=Array.isArray(r.casos)
    ? r.casos.map(c=>({...r,casos:[c]}))
    : r.pistas.flatMap(p=>r.bolinhas.map(n=>({...r,pistas:[p],bolinhas:[n]})));
  partes.forEach((q,i)=>writeFileSync(dir+"/"+arq.split("/").pop()+"-"+i+".json",JSON.stringify(q)));
}
JS
printf '%s\n' "$t"/casos/*.json | xargs -n1 -P5 bash -ec '
  t=$1; ref=$2
  node --no-warnings bancada/conferir.mjs comparar "$t/forcada" "$ref" > "$t/forcados/$(basename "$ref").log"
' _ "$t"
[[ $(grep -h ^IGUAL "$t"/forcados/*.log | wc -l) == 57 ]]
