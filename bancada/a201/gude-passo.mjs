// Mesma janela do passo nos dois lados. Alternar trechos curtos para
// reduzir a influência da carga, e anotar também CPU da thread principal.
import {pista,serie,tempo} from "./gude-comum.mjs";
import {SEMENTE} from "../pista.mjs";
const lados=["junta","piche"],mods={};
for(const lado of lados){
  const imp=f=>import("../../.gude-a201/"+lado+"/"+f+".js");
  const R=(await imp("rapier2d-compat-0.14.0.es")).default;
  await R.init();mods[lado]={R,F:await imp("fisica"),B:await imp("blocos")};
}
for(const id of ["fb20","fb100"]){
  const mundos={};
  for(const lado of lados){
    const {R,F,B}=mods[lado],p=B.montarPista(pista(id),{quantas:1000}).pista;
    const s=mundos[lado]=F.criarSimulacao(R,p,{quantas:1000,semente:SEMENTE});
    F.largar(s);tempo(()=>F.passo(s),300);
  }
  await serie("passo",id,...lados,lado=>{
    const {F}=mods[lado],s=mundos[lado];
    const inicio=process.threadCpuUsage();
    const ms=tempo(()=>F.passo(s),25);
    const cpu=process.threadCpuUsage(inicio);
    return {ms,cpu:(cpu.user+cpu.system)/25000,passo:s.passos};
  },12);
  for(const l of lados)mods[l].F.liberar(mundos[l]);
}
