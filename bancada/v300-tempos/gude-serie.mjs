import fs from "node:fs";
import {setTimeout as pausa} from "node:timers/promises";
import assert from "node:assert/strict";
import os from "node:os";
import versoes from "./versoes.json" with {type:"json"};
export const ler = f=>JSON.parse(fs.readFileSync(f));
export const carga = ()=>Number(fs.readFileSync("/proc/loadavg","utf8").split(" ")[0]);
export const pistas = ["cima4","tudo-caro"];
export const canhoes = [...pistas,"canhoes-198"];
export const definicao = (B,p)=>structuredClone(B.PISTAS_OFICIAIS[p]??ler(".local/"+p+".json"));
export async function serie(pr,pista,tomar,{base="base",blocos=5,ambiente="Node "+process.version,rotulo=pr}={}){
  const arq="dados/"+rotulo+".jsonl";
  fs.mkdirSync("dados",{recursive:true});
  const linhas=fs.existsSync(arq)?fs.readFileSync(arq,"utf8").trim().split("\n").map(JSON.parse).filter(x=>x.pista===pista&&x.base===base):[];
  let bons=linhas.filter(x=>x.valido).length;
  if(bons>=blocos)return;
  console.log(new Date().toISOString(),rotulo,base,pista,carga());
  async function esperar(){
    while(carga()>12)await pausa(3000);
  }
  await esperar();
  if(ambiente.startsWith("Node"))for(const lado of [base,pr])await tomar(lado);
  for(let i=linhas.length;bons<blocos;i++){
    await esperar();
    const x={pr,base,pista,ambiente,cpu:os.cpus()[0].model,inicio:new Date().toISOString(),i,amostras:[],load1:[]};
    const cargaAtual=()=>{const n=carga();x.load1.push(n);return n};
    const timer=globalThis.setInterval(()=>cargaAtual(),1000);
    try{
      for(const lado of [base,pr,pr,base]){
        if(cargaAtual()>12)break;
        const dados=await tomar(lado);
        for(const v of Object.values(dados))assert(Number.isFinite(v),JSON.stringify(dados));
        x.amostras.push({lado,sha:versoes[lado],dados});
        if(cargaAtual()>12)break;
      }
    }finally{clearInterval(timer)}
    x.valido=x.amostras.length===4&&Math.max(...x.load1)<=12;
    x.fim=new Date().toISOString();
    fs.appendFileSync(arq,JSON.stringify(x)+"\n");
    if(x.valido)bons++;
  }
}
