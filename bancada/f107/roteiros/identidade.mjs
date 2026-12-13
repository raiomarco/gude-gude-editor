import {janela} from "./janela.mjs";
import assert from "node:assert/strict";
await janela(async page=>{
  const res=await page.evaluate(async()=>{
    const {abrirMotorDoTeste}=await import("/worker-testar/teste-no-worker.js");
    const B=await import("/worker-testar/blocos.js");
    const {pista}=B.montarPista(B.PISTAS_OFICIAIS.cima1);
    const criar=[], grades=[], passos=[];
    const enviar=Worker.prototype.postMessage;
    Worker.prototype.postMessage=function(m,...args){
      if(m.acao==="criar") criar.push(["pista" in m,m.enviarGrade]);
      return enviar.call(this,m,...args);
    };
    const primeira=Symbol(), segunda=Symbol();
    for(const abertura of [primeira,primeira,segunda,undefined,undefined]){
      if(abertura===segunda) Object.assign(pista,B.montarPista(B.PISTAS_OFICIAIS.cima2).pista);
      const motor=abrirMotorDoTeste(pista,{quantas:30,semente:123456789},()=>{throw Error("Worker");},abertura);
      await motor.pronto;
      grades.push(motor.sim.gradeDosPisos);
      await motor.largar();
      await motor.avancar();
      passos.push([motor.sim.passos,motor.sim.bolinhas[0].x,motor.sim.bolinhas[0].y]);
      motor.fechar();
    }
    return {criar,passos,grades:grades.map(g=>g?.size),mesma:grades.map((g,i)=>g===grades[i-1])};
  });
  console.log(JSON.stringify(res));
  assert.deepEqual(res.criar,[true,false,true,true,true].map(x=>[x,x]));
  assert.deepEqual(res.mesma,[false,true,false,false,false]);
  assert.deepEqual(res.passos[0],res.passos[1]);
  assert.notEqual(res.grades[1],res.grades[2]);
  assert.equal(res.grades[2],res.grades[4]);
  assert.deepEqual(res.passos[2],res.passos[4]);
});
