import {appendFileSync,readFileSync} from "node:fs";
import {setTimeout as esperar} from "node:timers/promises";
import {definicaoDaPista} from "../pista.mjs";
import * as B from "../../.gude-a201/pura/blocos.js";
export const carga=()=>+readFileSync("/proc/loadavg","utf8").split(" ")[0];
export function pista(id){
  if(!id.startsWith("fb"))return structuredClone(definicaoDaPista(B,id));
  const n=+id.slice(2), blocos=[];
  const por=(tipo,x,params={})=>blocos.push({id:blocos.length+1,tipo,x,y:0,params:{giro:0,...params}});
  por("comeco_reto",0);
  for(let i=0;i<n;i++){
    por("barreira",400+i*200,{comprimento:200,corredor:800});
    por("freio",410+i*200,{comprimento:180,largura:800,velocidade:40});
  }
  por("final",400+n*200,{corredor:800});
  return {nome:id,autor:"Bancada",tema:"classico",modo:"cima",jogo:"3.0",blocos};
}
export const ponto=p=>{
  const {entrada:e}=p.blocos.find(b=>B.BLOCOS[b.tipo].final);
  return [e.p[0]-100*Math.cos(e.t),e.p[1]-100*Math.sin(e.t)];
};
export function gravar(nome,linha){
  console.log(nome,JSON.stringify(linha));
  appendFileSync("bancada/a201/dados/"+nome+".jsonl",JSON.stringify(linha)+"\n");
}
export async function serie(nome,id,a,b,medir,n=3){
  for(let i=0;i<n;i++)for(const lado of [a,b,b,a]){
    while(carga()>60)await esperar(10000);
    const load1=carga(),dados=await medir(lado);
    gravar(nome,{id,i,lado,load1,fim:carga(),dados});
  }
}
export function tempo(fn,n=1){
  const t=performance.now();
  for(let i=0;i<n;i++)fn(i);
  return (performance.now()-t)/n;
}
