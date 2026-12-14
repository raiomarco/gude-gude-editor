import {Worker,parentPort,workerData,isMainThread} from "node:worker_threads";
import {writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {bandeiras} from "./bandeiras.mjs";
import assert from "node:assert/strict";
if(!isMainThread){
  globalThis.self=globalThis;
  globalThis.postMessage=(m,t)=>parentPort.postMessage(m,t);
  await import(workerData.href);
  parentPort.on("message",data=>self.onmessage({data}));
}else{
  const t=process.argv[2],ativos=[];
  globalThis.Worker=class {
    constructor(url){
      this.w=new Worker(new URL(import.meta.url),{workerData:{href:url.href}});
      ativos.push(this.w);
    }
    addEventListener(tipo,fn){
      this.w.on(tipo,msg=>tipo==='message'?fn({data:msg}):fn({message:String(msg),preventDefault(){}}));
    }
    postMessage(m){this.w.postMessage(m)}
    terminate(){this.w.terminate()}
  };
  const {definicaoDaPista,SEMENTE}=await import(t+"/ref/bancada/pista.mjs");
  const B=await import(t+"/base/blocos.js"),F=await import(t+"/base/fisica.js");
  const R=(await import(t+"/base/rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const {habilitarCortes}=await import(t+"/r5/cortes.mjs");
  const {mkdirSync}=await import("node:fs");
  const pasta=t+"/motor";
  mkdirSync(pasta,{recursive:true});
  for(const f of ["teste-no-worker.js","teste-worker.js"]){
    let s=habilitarCortes(f,execFileSync("git",["show","97eb88f:"+f],{cwd:t+"/aud",encoding:"utf8"})).replaceAll("motor.adiantar();","");
    s=s.replaceAll('from "./','from "../base/').replaceAll('import("./','import("../base/');
    s=s.replace("numeros, extras, eventos, pedacos,","provaF69: assinatura(sim), numeros, extras, eventos, pedacos,").replace("function aplicarRetrato(sim, m) {","$&\n  sim.provaF69 = m.provaF69;");
    writeFileSync(pasta+"/"+f,s);
  }
  const {abrirMotorDoTeste}=await import(pasta+"/teste-no-worker.js");
  try{
    for(const [nome,pontos] of Object.entries(bandeiras)){
      const pista=B.montarPista(definicaoDaPista(B,nome),{quantas:30}).pista;
      const abertura=Symbol();
      for(const ponto of pontos){
        const opcoes={quantas:30,semente:SEMENTE,lugares:F.lugaresNoCheckpoint(pista,ponto,30)};
        const motor=abrirMotorDoTeste(pista,opcoes,()=>{throw Error("Falha no Worker")},abertura);
        await motor.pronto;
        const sim=F.criarSimulacao(R,pista,opcoes);
        try{
          F.largar(sim);assert(await motor.largar());
          for(let i=0;i<=300;i++){
            if(i){F.passo(sim);await motor.avancar()}
            assert.equal(sim.passos,motor.sim.passos);
            assert.equal(F.assinatura(sim),motor.sim.provaF69);
            for(const b of sim.bolinhas)for(const k of ["x","y","ax","ay","g","ag","viva","chegou"])assert.equal(motor.sim.bolinhas[b.id][k],b[k]);
          }
          console.log(JSON.stringify({nome,ponto,passos:sim.passos,assinatura:F.assinatura(sim),workers:ativos.length}));
        }finally{F.liberar(sim);motor.fechar()}
      }
    }
  }finally{for(const w of ativos)await w.terminate()}
}
