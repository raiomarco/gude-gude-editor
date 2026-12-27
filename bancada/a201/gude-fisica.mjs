import {Session} from "node:inspector/promises";
import assert from "node:assert/strict";
import {pista,ponto,serie,tempo,gravar,carga} from "./gude-comum.mjs";
import {SEMENTE} from "../pista.mjs";
const mods={};
async function mod(lado){
  if(!mods[lado]){
    const imp=f=>import("../../.gude-a201/"+lado+"/"+f+".js");
    const R=(await imp("rapier2d-compat-0.14.0.es")).default;
    await R.init();
    mods[lado]={F:await imp("fisica"),B:await imp("blocos"),R};
  }
  return mods[lado];
}
async function perfil(id,acao,fn){
  const s=new Session();s.connect();
  await s.post("Profiler.enable");await s.post("Profiler.setSamplingInterval",{interval:100});
  const load1=carga();
  await s.post("Profiler.start");
  const ms=tempo(fn);
  const {profile:p}=await s.post("Profiler.stop");s.disconnect();
  const pais={},somas={},proprias={},nomes={};
  for(const q of p.nodes){
    nomes[q.id]=q.callFrame.functionName||"anonima";
    for(const f of q.children||[])pais[f]=q.id;
  }
  for(let k of p.samples){
    const nome=nomes[k];proprias[nome]=(proprias[nome]||0)+1;
    const vistos=new Set();
    for(;k;k=pais[k])vistos.add(nomes[k]);
    for(const f of vistos)somas[f]=(somas[f]||0)+1;
  }
  const filtrar=x=>Object.fromEntries(Object.entries(x).filter(([f,n])=>n>p.samples.length*.01||/frear|freioEmbaixo|passarBarreiras/.test(f)).sort((a,b)=>b[1]-a[1]));
  gravar("perfil",{id,acao,load1,ms,n:p.samples.length,inclusivas:filtrar(somas),proprias:filtrar(proprias)});
}
async function medir(lado,id,sonda=false){
  const {F,B,R}=await mod(lado);
  const r={};
  let p,lugares,sim;
  r.montar=tempo(()=>{p=B.montarPista(pista(id),{quantas:1000}).pista});
  const pt=ponto(p), checkpoint=()=>{lugares=F.lugaresNoCheckpoint(p,pt,500)};
  checkpoint();
  r.checkpoint=tempo(checkpoint,4);r.lugares=lugares.length;
  r.criar=tempo(()=>{sim=F.criarSimulacao(R,p,{quantas:1000,semente:SEMENTE})});
  assert.equal(sim.bolinhas.length,1000);
  F.liberar(sim);
  r.recomecar=tempo(()=>{sim=F.criarSimulacao(R,p,{quantas:1000,semente:SEMENTE})});
  F.largar(sim);
  const passo=()=>F.passo(sim);
  tempo(passo,120);
  r.passo=tempo(passo,180);
  r.piche=sim.bolinhas.filter(b=>b.noFreio).length;
  r.barreira=sim.bolinhas.filter(b=>b.barreira>=0).length;
  if(sonda){
    await perfil(id,"passo",()=>tempo(passo,450));
    await perfil(id,"checkpoint",()=>tempo(checkpoint,Math.min(200,Math.ceil(800/r.checkpoint))));
  }
  F.liberar(sim);
  return r;
}
const [a="antiga",b="pura",...ids]=process.argv.slice(2);
for(const id of ids.length?ids:["cima1","tudo-caro","fb20","fb100"]){
  if(a==="perfil"){await medir(b,id,true);continue}
  const base=id.startsWith("fb")?"pura":a,outra=id.startsWith("fb")?"junta":b;
  const rodar=l=>medir(l,id);
  for(const l of [base,outra])await rodar(l);
  await serie("fisica",id,base,outra,rodar);
}
