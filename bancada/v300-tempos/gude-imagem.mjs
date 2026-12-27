import fs from "node:fs";
import assert from "node:assert/strict";
import {setTimeout as pausa} from "node:timers/promises";
import {carga,definicao} from "./gude-serie.mjs";
import * as B from "./.local/base/blocos.js";
import versoes from "./versoes.json" with {type:"json"};

async function renderizar({d,nova}){
  const F=await import("./fisica.js");
  const {default:R}=await import("./rapier2d-compat-0.14.0.es.js");
  await R.init();
  performance.now=()=>1000;
  const resultados={};
  const assinatura=async rgba=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",rgba))).map(x=>x.toString(16).padStart(2,"0")).join("");
  async function guardar(nome,c){
    const pixels=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    resultados[nome]=await assinatura(pixels);
    if(nome==="editor"){
      for(const i of [0,Math.floor(pixels.length/2),pixels.length-1]){
        pixels[i]^=1;
        if(await assinatura(pixels)===resultados[nome])throw Error("controle RGBA");
        pixels[i]^=1;
      }
    }
  }
  ed.abrirDefinicao(d);
  ed.quadro(1000);await guardar("editor",document.getElementById("ed-tela"));
  const p=ed.p,c=document.createElement("canvas");c.width=480;c.height=260;
  const g=c.getContext("2d");
  for(let i=0;i<2;i++){
    des.desenharPistaPequena(g,p,c.width,c.height,10,p);await guardar("mini"+i,c);
  }
  const lugares=nova?F.lugaresNoCheckpoint(p,[d.blocos[3].x,d.blocos[3].y],24):null;
  const sim=F.criarSimulacao(R,p,{quantas:24,semente:123456789,lugares,adiarCelulas:true});
  F.largar(sim);
  c.width=960;c.height=540;
  const desenho=des.criarDesenho(p,{...des.VISUAL_PADRAO,tema:p.tema});
  const caixa=p.caixa,cam={x:(caixa.x1+caixa.x2)/2,y:(caixa.y1+caixa.y2)/2,zoom:Math.min(900/(caixa.x2-caixa.x1),500/(caixa.y2-caixa.y1))};
  resultados.cam=cam;
  for(let i=0;i<2;i++){
    for(let j=0;j<30;j++)F.passo(sim);
    if(nova&&i===1)F.derrubarBlocos(sim,new Set([3,4]));
    des.desenharQuadro(desenho,g,cam,c.width,c.height,1,sim,0,1000+i*500);
    await guardar("corrida"+i,c);
  }
  resultados.fisica=F.assinatura(sim);
  F.liberar(sim);
  return resultados;
}
export async function imagens(ctx,raiz,ambiente){
  const saida=[];
  for(const pista of ["nova","cima4","tudo-caro","canhoes-198"]){
    const nova=pista==="nova";
    const d=nova?JSON.parse(fs.readFileSync(".local/nova.json")):definicao(B,pista);
    let ref;
    for(const lado of ["base",...Object.keys(versoes)]){
      while(carga()>12)await pausa(3000);
      const page=await ctx.newPage();
      try{
        await page.addInitScript(()=>{window.requestAnimationFrame=()=>0;Math.random=()=>0.125});
        await page.goto(raiz+"/"+lado+"/0/");
        await page.evaluate(()=>document.fonts.ready.then(()=>true));
        const r=await page.evaluate(renderizar,{d,nova});
        if(!ref)ref=r;
        assert.deepEqual(r,ref,pista+" "+lado);
        saida.push({ambiente,pista,lado,...r,controlesRGBA:3,load1:carga()});
      }finally{await page.close()}
    }
    console.log(pista,"igual");
    fs.writeFileSync("imagens.jsonl",saida.map(x=>JSON.stringify(x)).join("\n")+"\n");
  }
}
