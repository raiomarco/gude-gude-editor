// Verifica os registros salvos sem rodar a bancada de novo.
import fs from "node:fs";
import assert from "node:assert/strict";
import versoes from "./versoes.json" with {type:"json"};
import {resumo} from "./gude-resumo.mjs";

const ler = f => fs.readFileSync(f,"utf8").trim().split("\n").map(JSON.parse);
const cenarios = resumo();
const vistos = new Set();
let validos=0, descartes=0;
for(const arq of fs.readdirSync("dados").filter(f=>f.endsWith(".jsonl"))){
  for(const bloco of ler("dados/"+arq)){
    const {pr,base,amostras,load1,valido}=bloco;
    assert(versoes[pr] && versoes[base] && pr!==base,arq);
    const ordem=[base,pr,pr,base];
    for(const [i,a] of amostras.entries()){
      assert.equal(a.lado,ordem[i]);
      assert.equal(a.sha,versoes[a.lado]);
      assert(Object.values(a.dados).every(Number.isFinite));
    }
    assert.equal(valido,amostras.length===4 && Math.max(...load1)<=12);
    if(!valido){descartes++;continue}
    validos++;
    if(base==="base")vistos.add(pr);
  }
}
for(const c of cenarios)assert(c.linhas.length>=5,JSON.stringify(c));
const provas=ler("prova.jsonl"), imagens=ler("imagens.jsonl");
for(const lado of Object.keys(versoes)){
  if(lado!=="base")assert(vistos.has(lado),lado);
  const fisica=provas.filter(x=>x.lados?.includes(lado));
  assert.equal(new Set(fisica.map(x=>x.pista)).size,11,lado);
  for(const p of fisica)assert.equal(p.fotos,28);
  const cenas=imagens.filter(x=>x.lado===lado);
  assert.equal(new Set(cenas.map(x=>x.pista)).size,4,lado);
  for(const c of cenas){
    const a=imagens.find(x=>x.lado==="base" && x.pista===c.pista);
    for(const k of ["cam","fisica","editor","mini0","mini1","corrida0","corrida1"])assert.deepEqual(c[k],a[k],lado);
    assert.equal(c.controlesRGBA,3);
  }
}
assert.equal(new Set(provas.filter(p=>p.acusado).map(p=>p.controle)).size,4);
console.log({propostas:vistos.size,validos,descartes,campos:cenarios.length});
