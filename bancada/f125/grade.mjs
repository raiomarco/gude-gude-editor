import assert from "node:assert/strict";
import {readdirSync,appendFileSync} from "node:fs";
const [t,arquivo]=process.argv.slice(2);
const {montarPistaDaBancada}=await import(t+"/ref/bancada/pista.mjs");
const B=await import(t+"/base/blocos.js");
const R=(await import(t+"/base/rapier2d-compat-0.14.0.es.js")).default;
await R.init();
const [V,F,A]=await Promise.all(["base","fina","dez"].map(v=>import(t+"/"+v+"/fisica.js")));
const nomes=["cima1","cima2","cima3","cima4",...["estresse","teste"].flatMap(dir=>
  readdirSync(t+"/ref/bancada/pistas-"+dir).filter(x=>x.endsWith(".json")).map(x=>x.slice(0,-5)))];
assert.equal(nomes.length,22);
function conferir(c,f,v) {
  for(const k of ["x1","y1","nx","ny","dx","dy","colunas","vazio"]) assert.equal(c[k],f[k]);
  assert.equal(c.blocos.size,f.blocos.size);
  assert.deepEqual(c.valores,f.valores);
  for(const k of ["x1","y1","nx","ny"]) assert.equal(c[k],v[k]);
  for(let j=0;j<c.ny;j++) for(let i=0;i<c.nx;i++){
    const x=i+c.dx,y=j+c.dy,k=j*c.nx+i;
    const chave=Math.floor(y/8)*c.colunas+Math.floor(x/8);
    const b=c.blocos.get(chave);
    assert.equal(b,f.blocos.get(chave));
    const valor=b===undefined?c.vazio:c.valores[b+(y%8)*8+x%8];
    assert.equal(valor>>>1,v.zona[k]+1);
    assert.equal(valor&1,v.piso[k]);
  }
}
for(const nome of nomes){
  const montar=()=>montarPistaDaBancada(B,nome);
  const p=montar();
  const lugares=F.lugaresNoCheckpoint(p,F.lugaresDaLargada(p,30,123456789)[0],30);
  assert(lugares.length,nome);
  const op={quantas:lugares.length,semente:123456789,lugares};
  const v=V.criarSimulacao(R,montar(),op), f=F.criarSimulacao(R,p,op);
  V.largar(v); F.largar(f);
  const a=A.criarSimulacao(R,montar(),{...op,adiarCelulas:true});
  const cedo=A.criarSimulacao(R,montar(),{...op,adiarCelulas:true});
  let fatias=0;
  while(a.completarCelulas){assert.equal(a.celulas,null);a.completarCelulas(()=>true);fatias++;}
  cedo.completarCelulas(()=>true);
  A.largar(a); A.largar(cedo);
  for(const sim of [a,cedo]){
    assert.equal(sim.passos,0);
    conferir(sim.celulas,f.celulas,v.celulas);
    A.passo(sim);
  }
  V.passo(v); F.passo(f);
  for(const sim of [a,cedo,f])assert.equal(A.assinatura(sim),V.assinatura(v));
  const linha=[nome,lugares.length,fatias,v.celulas.nx*v.celulas.ny,V.assinatura(v),"OK"].join("\t");
  appendFileSync(arquivo,linha+"\n");console.log(linha);
  for(const sim of [v,f,a,cedo])A.liberar(sim);
}
