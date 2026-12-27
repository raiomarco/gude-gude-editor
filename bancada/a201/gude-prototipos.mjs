import assert from "node:assert/strict";
import {pista,ponto,serie,tempo,gravar} from "./gude-comum.mjs";
import {SEMENTE} from "../pista.mjs";

const modulos={};
for(const lado of ["pura","junta","checkpoint","piche"]){
  const imp=nome=>import("../../.gude-a201/"+lado+"/"+nome+".js");
  const R=(await imp("rapier2d-compat-0.14.0.es")).default;
  await R.init();
  modulos[lado]={R,B:await imp("blocos"),F:await imp("fisica")};
}
function montar(lado,id){
  const {B}=modulos[lado];
  const {pista:p}=B.montarPista(pista(id),{quantas:1000});
  if(id.startsWith("fb")){
    assert.equal(p.freios.length,+id.slice(2));
    assert.equal(p.barreiras.length,+id.slice(2));
  }
  return p;
}
function iguais(a,b){
  if(Array.isArray(a)){
    assert.equal(a.length,b.length);
    a.forEach((v,i)=>iguais(v,b[i]));
  }else assert(Object.is(a,b),a+" / "+b);
}
function estado(s){
  return [s.passos,s.tempo,s.bolinhas.map(b=>{
    const v=b.viva?b.corpo.linvel():{},p=b.viva?b.corpo.translation():{};
    return [b.id,b.ax,b.ay,b.ag,b.x,b.y,b.g,b.viva,b.chegou,b.tempo,b.caiu,b.lenta,b.parada,b.barreira,b.noFreio?.bloco,
      p.x,p.y,v.x,v.y,b.viva&&b.corpo.angvel(),b.viva&&b.corpo.rotation()];
  }),s.chegaram.map(b=>[b.id,b.tempo]),s.sairam.map(b=>[b.id,b.tempo]),s.barreiras.map(q=>q.batidas.map(b=>[b.passo,b.lado]))];
}
for(const id of ["fb20","fb100"]){
  const lados=["pura","junta","checkpoint","piche"];
  const sims=lados.map(l=>{
    const {F,R}=modulos[l],p=montar(l,id);
    const s=F.criarSimulacao(R,p,{quantas:1000,semente:SEMENTE});
    F.largar(s);return s;
  });
  for(let i=1;i<=600;i++){
    lados.forEach((l,j)=>modulos[l].F.passo(sims[j]));
    if(i%10===0){
      const e=estado(sims[0]);
      for(const s of sims.slice(1))iguais(e,estado(s));
    }
  }
  gravar("extra",{id,lados,passos:600,pontos:60,bolinhas:sims[0].bolinhas.length});
  lados.forEach((l,j)=>modulos[l].F.liberar(sims[j]));
}
for(const id of ["cima1","cima2","cima3","cima4","tudo-caro","freio-e-barreira","freio-barreira-queda","fb20","fb100"]){
  const ps=Object.fromEntries(["pura","junta","checkpoint"].map(l=>[l,montar(l,id)]));
  const pt=ponto(ps.pura);
  const pontos=[pt,...ps.pura.blocos.filter(b=>b.entrada).filter((_,i,a)=>i%Math.ceil(a.length/6)===0).map(b=>b.entrada.p)];
  const lugares=(l,q)=>modulos[l].F.lugaresNoCheckpoint(ps[l],q,500);
  let total=0;
  for(const q of pontos){
    const ref=lugares("pura",q);
    iguais(ref,lugares("junta",q));iguais(ref,lugares("checkpoint",q));total+=ref.length;
  }
  gravar("extra",{id,pontos:pontos.length,total});
  if(["cima1","tudo-caro","fb20","fb100","freio-e-barreira"].includes(id)){
    await serie("checkpoint",id,"junta","checkpoint",l=>({ms:tempo(()=>lugares(l,pt),id==="tudo-caro"?1:6)}));
  }
}
for(const id of ["fb20","fb100","freio-e-barreira","cima1"]){
  function medir(l){
    const {R,F}=modulos[l],p=montar(l,id);
    let s;
    const criar=tempo(()=>{s=F.criarSimulacao(R,p,{quantas:1000,semente:SEMENTE})});
    F.largar(s);
    const passo=()=>F.passo(s);
    tempo(passo,300);
    const ms=tempo(passo,450);
    F.liberar(s);
    return {ms,criar};
  }
  for(const l of ["junta","piche"])medir(l);
  await serie("piche",id,"junta","piche",medir,4);
}
