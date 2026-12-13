import {readFileSync} from "node:fs";
import {med} from "./densas.mjs";
import assert from "node:assert/strict";
const rows=readFileSync("ev/b16-reteste.log","utf8").trim().split("\n").filter(s=>s.startsWith("{")).map(s=>JSON.parse(s)).filter(r=>r.nome);
assert.equal(rows.length,36);
for(const k of ["quadroMs","sincronizadoMs","rapido"]){
 const series=Object.values(Object.groupBy(rows,r=>r.rodada)).map(l=>{
   const {base,aa,nova}=Object.fromEntries(l.map(r=>[r.id,med(r.quadros.filter(q=>q.rotulo.startsWith("movimento")).map(q=>q[k]))]));
   const controle=(base+aa)/2;
   return {controle,base,aa,nova,ganho:100*(1-nova/controle),aaPct:100*Math.abs(base-aa)/controle};
 });
 console.log(JSON.stringify({k,medianas:Object.fromEntries(Object.keys(series[0]).map(key=>[key,med(series.map(x=>x[key]))])),series}));
}
