import {readFileSync,readdirSync,writeFileSync} from "node:fs";
import {createHash} from "node:crypto";
import assert from "node:assert/strict";
import {pistas} from "./pistas.mjs";
const [t,id]=process.argv.slice(2);
const log=d=>console.log(JSON.stringify({id,...d}));
const {definicaoDaPista}=await import(t+"/ref/bancada/pista.mjs");
const B=await import(t+"/base/blocos.js"), M=await import(t+"/"+id+"/blocos.js");
const ids=[...Object.keys(B.PISTAS_OFICIAIS),...readdirSync(t+"/ref/bancada/pistas-estresse").filter(f=>f.endsWith(".json")).map(f=>f.slice(0,-5)),
  "botao-e-porta","portal-e-encontro","pecas-v25","funil-com-pinos","bumper-e-caixa"];
const defs=ids.map(nome=>[nome,definicaoDaPista(B,nome)]).concat(pistas(B).map(d=>[d.nome,d]));
const sha=x=>createHash("sha256").update(JSON.stringify(x)).digest("hex");
let montagens=0,lados=0;
for(const [nome,def] of defs) for(const quantas of [200,1000]) for(const encontros of [true,false]) {
  const [a,b]=[B,M].map(mod=>mod.montarPista(structuredClone(def),{quantas,encontros}));
  assert.deepEqual(b.pista.ladoDasParedes,a.pista.ladoDasParedes);
  for(const z of [a,b]) delete z.pista.msDosEncontros;
  assert.deepEqual(b,a,nome);
  lados+=a.pista.ladoDasParedes.length;montagens++;
  log({nome,quantas,encontros,lados:a.pista.ladoDasParedes.length,sha:sha(a.pista.ladoDasParedes),analise:sha(a)});
}
// Somente expõe internos das cópias, com importações absolutas.
async function internos(alvo) {
  let s=readFileSync(t+"/"+alvo+"/blocos.js","utf8").replaceAll('from "./','from "file://'+t+'/'+alvo+'/');
  const i=s.indexOf("  // BOTÃO NA PAREDE"),j=s.indexOf("  const pontos = pista.blocos",i);
  assert(i>0 && j>i);
  s+='\nexport {ladosDasParedes,ESPESSURA};\nexport function marcar(pista){\n'+s.slice(i,j)+'\n}\n';
  if(s.includes("function prepararPoligono"))s+='export {prepararPoligono,dentroDaFaixa};';
  const tmp=t+"/internos-"+id+"-"+alvo+".mjs";
  writeFileSync(tmp,s);
  return import(tmp);
}
const [A,C]=await Promise.all([internos('base'),internos(id)]);
let botoes=0,chapados=0,poligonos=0,pontos=0,naoFinitos=0,arrays=0;
for (const n of [31,32,33,64,100]) for (const m of [511,512,513,543,544,545,1024]) {
  const paredes=Array.from({length:m},(_,i)=>[i*200,0,i*200,i%2?100:0]);
  const raio=15, limite=raio+A.ESPESSURA/2;
  const def={paredes,botoes:Array.from({length:n},(_,i)=>{
    const x=200*[0,1,31,32,33,m-2,m-1][i%7];
    return {centro:[x+limite+[0,-1e-7,1e-7,-limite,2][i%5],0],raio};
  })};
  const lista=[A,C].map(mod=>{const p=structuredClone(def);mod.marcar(p);return p.botoes.map(u=>u.naParede)});
  assert.deepEqual(lista[0],lista[1]);
  assert.deepEqual(lista[1].slice(0,5),[false,true,false,true,false]);
  botoes+=n;chapados+=lista[0].filter(Boolean).length;
  log({botoes:n,paredes:m,naParede:lista[0]});
}
const paredes=Array.from({length:64},(_,i)=>[i*8-256,-20,i*8-248,15]);
const valores=[NaN,Infinity,-Infinity];
for(const n of [15,16,17,32,127,512])for(let k=0;k<32;k++) {
  const q=Array.from({length:n},(_,i)=>[180*Math.cos(i*2*Math.PI/n),200*Math.sin(i*2*Math.PI/n)]);
  if(k%4)q[k%n][k%2]=valores[k%3];
  const chao=new Map([[1,{pisos:[q],miolos:[]}]]);
  const args=[paredes,paredes.map(()=>1),chao];
  assert.deepEqual(C.ladosDasParedes(...args),A.ladosDasParedes(...args));arrays++;
  if(!C.prepararPoligono||n<16)continue;
  const p=C.prepararPoligono(q);poligonos++;
  for(let i=0;i<1100;i++) {
    const [x,y]=i<n?q[i]:i%9===0?[valores[i%3],i%401-200]:i%11===0?[i%401-200,valores[i%3]]:[(i*31)%413-206,(i*17)%421-210];
    const dentro=C.dentroDaFaixa(x,y,p)??C.dentroDoPoligono(x,y,q);
    assert.equal(dentro,A.dentroDoPoligono(x,y,q));pontos++;
    if(!p.finita||!Number.isFinite(x)||!Number.isFinite(y))naoFinitos++;
  }
}
log({montagens,lados,botoes,chapados,poligonos,pontos,naoFinitos,arrays});
