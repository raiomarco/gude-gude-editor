import {janela} from "./janela.mjs";
import {pistas} from "./pistas.mjs";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
await janela(async (page,t)=>{
  const def=pistas(await import(t+"/base/blocos.js"))[0];
  const cdp=await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
  await page.evaluate(async def=>{
    const a=await import("/anterior/codigo.js?A"),aa=await import("/anterior/codigo.js?AA"),b=await import("/codificar/codigo.js");
    window.medir=lado=>{
      const m={A:a,AA:aa,B:b}[lado];
      const t=performance.now();
      const codigo=m.codificar(def,"Bancada");
      return {ms:performance.now()-t,codigo};
    };
  },def);
  const ordens=[["A","B","AA"],["AA","B","A"],["B","A","AA"],["AA","A","B"],["A","AA","B"],["B","AA","A"]];
  const linhas=[];
  let codigo;
  for(let i=-1;i<9;i++){
    const ordem=ordens[(i+6)%6], ms={};
    for(const lado of ordem){
      const x=await page.evaluate(lado=>window.medir(lado),lado);
      codigo??=x.codigo;
      assert.equal(x.codigo,codigo);
      ms[lado]=x.ms;
      console.log(JSON.stringify({i,lado,ms:x.ms,sha256:createHash("sha256").update(codigo).digest("hex")}));
    }
    if(i>=0) linhas.push(ms);
  }
  const med=lista=>lista.sort((a,b)=>a-b)[Math.floor(lista.length/2)];
  const a=med(linhas.map(l=>(l.A+l.AA)/2)), b=med(linhas.map(l=>l.B));
  const aaMax=Math.max(...linhas.map(l=>Math.abs(l.A-l.AA)/((l.A+l.AA)/2)));
  const ganho=med(linhas.map(l=>1-l.B/((l.A+l.AA)/2)));
  console.log(JSON.stringify({pecas:def.blocos.length,ligacoes:def.blocos.filter(q=>q.tipo==="ligacao").length,cpu:4,trios:linhas.length,a,b,aaMax,ganho}));
  assert(ganho>aaMax);
});
