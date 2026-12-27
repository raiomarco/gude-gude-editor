import fs from "node:fs";
import {setTimeout as pausa} from "node:timers/promises";
import assert from "node:assert/strict";
import {carga,definicao} from "./gude-serie.mjs";
import versoes from "./versoes.json" with {type:"json"};
import R from "./.local/base/rapier2d-compat-0.14.0.es.js";
await R.init();
const mod=(lado,arq)=>import("./.local/"+lado+"/"+arq+".js");
function nova(B,velocidade){
  const blocos=B.encadear(["comeco","reta","barreira","reta","reta","final"].map((tipo,i)=>({tipo,id:i+1,params:{}})));
  const b=blocos[1],freio=B.blocoNovo("freio",7,b.x,b.y,b.params.giro);
  freio.params.velocidade=velocidade;
  blocos.push(freio);
  return {nome:"Freio e barreira",blocos,tema:"classico"};
}
function registrar(sim){
  return {
    passos:sim.passos,tempo:sim.tempo,
    bolinhas:sim.bolinhas.map(b=>{
      const {corpo,colisor,...dados}=b;
      if(!corpo)return dados;
      const {x,y}=corpo.translation(),v=corpo.linvel();
      return {...dados,pos:[x,y],v:[v.x,v.y],rot:corpo.rotation(),giro:corpo.angvel(),dorme:corpo.isSleeping()};
    }),
    sairam:sim.sairam.map(b=>b.id),chegaram:sim.chegaram.map(b=>b.id),mortes:sim.mortes??[],
    rotores:sim.rotores.map(r=>[r.angulo,r.anterior,r.caiu]),caidos:[...sim.blocosCaidos??[]]
  };
}
function comparar(a,b,caminho=""){
  if(Object.is(a,b))return;
  if(!a||!b||typeof a!=="object"||typeof b!=="object")throw Error(caminho+" "+a+" / "+b);
  const ks=Object.keys(a);
  if(ks.length!==Object.keys(b).length)throw Error(caminho+" chaves");
  for(const k of ks){
    if(!Object.hasOwn(b,k))throw Error(caminho+"."+k);
    comparar(a[k],b[k],caminho+"."+k);
  }
}
// A mesma fonte de física e montagem executa uma vez para todas as branches idênticas.
const grupos=new Map();
for(const lado of Object.keys(versoes)){
  const fontes=["blocos","fisica","versao","tartaruga"].map(arq=>fs.readFileSync(".local/"+lado+"/"+arq+".js","utf8")).join("\n");
  if(!grupos.has(fontes))grupos.set(fontes,[]);
  grupos.get(fontes).push(lado);
}
const saida=[];
for(const pista of ["cima1","cima2","cima3","cima4","tudo-caro","canhoes-198","longa","roletas","freio","checkpoint","queda"]){
  let ref;
  for(const lados of grupos.values()){
    while(carga()>12)await pausa(3000);
    const lado=lados[0],B=await mod(lado,"blocos"),F=await mod(lado,"fisica");
    const especial=["freio","checkpoint","queda"].includes(pista);
    if(pista==="queda"&&lado==="base")fs.writeFileSync(".local/nova.json",JSON.stringify(nova(B,70)));
    const d=especial?nova(B,pista==="queda"?70:30):definicao(B,pista);
    const a=B.montarPista(d);assert(a.ok,JSON.stringify(a.erros).slice(0,200));
    const P=a.pista,quantas=24;
    if(especial)assert(P.barreiras.length&&P.freios.length);
    const b=d.blocos[3];
    const lugares=especial&&pista!=="freio"?F.lugaresNoCheckpoint(P,[b.x,b.y],quantas):null;
    if(lugares)assert(lugares.length);
    const sim=F.criarSimulacao(R,P,{quantas,lugares,semente:123456789,adiarCelulas:lado==="grade-adiada"});
    F.largar(sim);
    const fotos=[];
    for(let i=0;i<=360;i++){
      if(i===65&&pista==="queda")F.derrubarBlocos(sim,new Set([3,4]));
      if(i===120&&pista==="freio")F.eliminar(sim,sim.bolinhas[0]);
      if(i%15===0||[65,66,121].includes(i)){
        const foto=structuredClone(registrar(sim));
        if(ref)comparar(ref[fotos.length],foto,[pista,lado,i].join("/"));
        fotos.push(foto);
      }
      if(i<360)F.passo(sim);
    }
    if(!ref)ref=fotos;
    const registro={pista,lados,fotos:fotos.length,bolinhas:sim.bolinhas.length,chegaram:sim.chegaram.length,sairam:sim.sairam.length,load1:carga()};
    F.liberar(sim);
    saida.push(registro);
  }
  if(pista==="freio"){
    const controle=(campo,i,mudar)=>{
      const copia=structuredClone(ref[i]);mudar(copia);
      assert.throws(()=>comparar(ref[i],copia));
      saida.push({pista,controle:campo,acusado:true});
    };
    controle("posição",1,x=>x.bolinhas[0].x+=0.001);
    controle("velocidade",2,x=>x.bolinhas[0].v[0]+=0.001);
    controle("eliminação",-1+ref.length,x=>x.sairam.push(-1));
    controle("chegada",ref.length-1,x=>x.chegaram.push(-1));
  }
  console.log(pista,grupos.size,ref.at(-1).chegaram.length,ref.at(-1).sairam.length);
  fs.writeFileSync("prova.jsonl",saida.map(x=>JSON.stringify(x)).join("\n")+"\n");
}
