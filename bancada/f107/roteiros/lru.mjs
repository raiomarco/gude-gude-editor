import {janela} from "./janela.mjs";
import assert from "node:assert/strict";
await janela(async page=>{
  const res=await page.evaluate(async()=>{
    const D=await import("/desenho-cache/desenho.js"), B=await import("/desenho-cache/blocos.js");
    const {adesivosDeImagem,adesivosDeCor}=await import("/desenho-cache/bolinhas.js");
    const d={atlasPorZoom:new Map()};
    const a=D.atlasDasBolinhas(d,.25), b=D.atlasDasBolinhas(d,.5);
    if(D.atlasDasBolinhas(d,.25)!==a) throw Error("Sem hit");
    const c=D.atlasDasBolinhas(d,.75);
    if(!a.canvas.width || !c.canvas.width || b.canvas.width || b.canvas.height) throw Error("LRU atlas");
    adesivosDeImagem[1]=adesivosDeCor[2];
    const novo=D.atlasDasBolinhas(d,.5);
    if(!novo.canvas.width || d.atlasPorZoom.size!==1) throw Error("Atlas novo");
    const {pista}=B.montarPista(B.PISTAS_OFICIAIS.cima4);
    const tela=document.createElement("canvas");
    tela.width=120;tela.height=60;
    const g=tela.getContext("2d");
    for(let i=0;i<64;i++) D.desenharPistaPequena(g,pista,120,60,3,i);
    const [primeira,segunda]=D.MINIATURAS.values();
    for(const i of [0,64]) D.desenharPistaPequena(g,pista,120,60,3,i);
    if(!primeira.width || D.MINIATURAS.size!==64) throw Error("LRU miniaturas");
    return [b.canvas,a.canvas,c.canvas,segunda].map(c=>[c.width,c.height]);
  });
  console.log(JSON.stringify({expulsaoAtlas:res[0],trocaSkin:res.slice(1,3),expulsaoMiniatura:res[3]}));
  assert.deepEqual(res,Array(4).fill([0,0]));
});
