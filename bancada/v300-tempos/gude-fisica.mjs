import {serie,pistas,canhoes,definicao} from "./gude-serie.mjs";
import assert from "node:assert/strict";
import R from "./.local/base/rapier2d-compat-0.14.0.es.js";
import * as B from "./.local/base/blocos.js";
await R.init();
const medir = f=>{const t=performance.now();f();return performance.now()-t};
const grupos={
  "grade-fina":pistas, "preparar-pista":pistas, "grade-laco":[...canhoes,"longa"],
  "grade-adiada":pistas, "batalha-vetor":pistas, "pas-casas":[...pistas,"cima3","roletas"]
};
for(const [pr,lista] of Object.entries(grupos)){
  if(process.argv[2]&&!process.argv.slice(2).includes(pr))continue;
  for(const pista of lista){
    const d=definicao(B,pista), an=B.montarPista(d);
    assert.ok(an.ok,pista);
    for(const base of pr==="grade-adiada"?["base","grade-fina"]:["base"]){
      for(const quantas of pr==="pas-casas"&&pistas.includes(pista)?[1000,200]:[pr==="batalha-vetor"?2:1000]){
        const opcoes={quantas,semente:123456789};
        const assinaturas=new Map();
        await serie(pr,pista,async lado=>{
          const F=await import("./.local/"+lado+"/fisica.js");
          const P={...an.pista}, dados={quantas};
          if(pr==="grade-laco"){
            const pisos=P.pisos.map(poligono=>({poligono}));
            dados.grade=medir(()=>{for(let i=0;i<5;i++){
              F.montarGrade(P.zonas); F.montarGrade(pisos,F.borda+2);
              if(P.turbos?.length)F.montarGrade(P.turbos);
              if(P.freios?.length)F.montarGrade(P.freios);
            }})/5;
            return dados;
          }
          const criar=()=>F.criarSimulacao(R,P,{...opcoes,adiarCelulas:lado==="grade-adiada"});
          let sim;
          if(pr==="preparar-pista")F.liberar(criar());
          dados.criar=medir(()=>{sim=criar()});
          const c=sim.celulas;
          if(pr==="grade-fina"){
            dados.bytes=c.valores?c.valores.byteLength+(c.blocos instanceof Map?0:4*c.colunas*(Math.floor((c.ny-1+c.dy)/8)+1)):c.zona.byteLength+c.piso.byteLength;
          }
          if(pr==="preparar-pista"){F.liberar(sim);return dados}
          F.largar(sim);
          const passos=n=>{for(let j=0;j<n;j++)F.passo(sim)};
          if(pr==="batalha-vetor"){
            const vetores=[],copias=[];
            sim.batalha={empurrar(b,v){vetores.push(v);copias.push(v.x)},depois(){}};
            sim.bolinhas.forEach((b,i)=>b.corpo.setLinvel({x:i?4:18,y:0},true));
            passos(1);
            assert.equal(vetores.length,2);
            Object.assign(dados,{primeiro:copias[0],segundo:copias[1],guardado:vetores[0].x,distintos:new Set(vetores).size});
          }else if(pr==="grade-adiada"){
            dados.inicio=medir(()=>passos(60))/60;
            dados.queda=medir(()=>F.derrubarBlocos(sim,new Set([P.blocoDoPiso.at(-2)])));
          }else{
            passos(pr==="pas-casas"?300:60);
            dados.passo=medir(()=>passos(120))/120;
          }
          const id=F.assinatura(sim);
          if(!assinaturas.has(quantas))assinaturas.set(quantas,id);
          assert.equal(id,assinaturas.get(quantas));
          F.liberar(sim);
          return dados;
        },{base,rotulo:pr+(quantas===200?"-200":"")});
      }
    }
  }
}
