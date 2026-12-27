// Separa a consulta à poça do passo completo. As entradas são as mesmas
// posições gravadas em uma corrida da versão integrada.
import {readFileSync,writeFileSync} from "node:fs";
import assert from "node:assert/strict";
import {pista,serie,tempo,gravar} from "./gude-comum.mjs";
import {SEMENTE} from "../pista.mjs";
const lados=["junta","piche"],modulos={};
for(const l of lados){
  const dir=".gude-a201/"+l+"/";
  writeFileSync(dir+"gude-consulta.js",readFileSync(dir+"fisica.js","utf8")+"\nexport {freioEmbaixo};\n");
  const imp=f=>import("../../"+dir+f+".js");
  const R=(await imp("rapier2d-compat-0.14.0.es")).default;
  await R.init();modulos[l]={R,F:await imp("gude-consulta"),B:await imp("blocos")};
}
for(const id of ["fb20","fb100","freio-e-barreira"]){
  const sims={};
  for(const l of lados){
    const {R,F,B}=modulos[l];
    const p=B.montarPista(pista(id),{quantas:1000}).pista;
    sims[l]=F.criarSimulacao(R,p,{quantas:1000,semente:SEMENTE});F.largar(sims[l]);
  }
  const pts=[],sim=sims.junta;
  for(let k=0;k<750;k++){
    if(k>=300&&k%3===0)for(const b of sim.bolinhas)if(b.viva&&!b.voo&&!b.tubo)pts.push({x:b.x,y:b.y});
    modulos.junta.F.passo(sim);
  }
  const consulta=(l,b)=>modulos[l].F.freioEmbaixo(sims[l],b)?.bloco;
  const bordas=sim.pista.freios.flatMap(f=>f.poligono.flatMap(([x,y])=>[-1e-9,0,1e-9].map(d=>({x,y:y+d}))));
  for(const b of [...pts,...bordas])assert(Object.is(consulta("junta",b),consulta("piche",b)));
  gravar("bordas",{id,amostras:pts.length,bordas:bordas.length});
  const medir=l=>{
    const {F}=modulos[l],s=sims[l];
    let dentro=0;
    const inicio=process.threadCpuUsage();
    const ms=tempo(()=>{for(const b of pts)if(F.freioEmbaixo(s,b))dentro++},3);
    const cpu=process.threadCpuUsage(inicio);
    return {ms,cpu:(cpu.user+cpu.system)/3000,dentro:dentro/3};
  };
  for(const l of lados)medir(l);
  await serie("consulta",id,...lados,medir,5);
  for(const l of lados)modulos[l].F.liberar(sims[l]);
}
