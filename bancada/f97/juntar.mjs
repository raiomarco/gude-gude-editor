import {readFileSync} from "node:fs";
import assert from "node:assert/strict";
const linhas=f=>readFileSync("ev/"+f,"utf8").trim().split("\n").filter(x=>x.startsWith("{")).map(x=>JSON.parse(x));
const resumo=linhas("resumo.jsonl");
for (const f of ["r5","cortes"]){
 const linhasGrupo=resumo.filter(x=>x.f.startsWith(f+"-"));assert.equal(linhasGrupo.length,16);
 for(const r of linhasGrupo) {
  assert.equal(Object.keys(r.tot).length,4);
  for(const tot of Object.values(r.tot))assert.equal(tot,f==="r5"?407:188);
  if(f==="cortes"){
   const fitas=linhas(r.f+".log").filter(x=>x.tipo==="fita");
   assert(fitas.length>=16);
   for(const fita of fitas){assert.equal(fita.cortes.length,6);assert.equal(fita.cameras.length,93);}
  }
 }
 console.log(f,linhasGrupo.length,linhasGrupo.reduce((s,r)=>s+r.tot["botao-caixa-base"],0),"por braço e referência",linhasGrupo.flatMap(r=>r.variantes).length,"variantes");
}
for(const l of "abcde"){
 const log=readFileSync("ev/fisica-"+l+".log","utf8");
 assert.equal(log.match(/^IGUAL /gm).length,50); assert.equal(log.match(/^OK:/gm).length,50);
}
console.log("Física dos cinco braços OK");
