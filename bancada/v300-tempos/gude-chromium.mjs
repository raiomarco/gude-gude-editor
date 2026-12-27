import fs from "node:fs";
import {createServer} from "node:http";
import {createSecureServer} from "node:http2";
import {execFileSync} from "node:child_process";
import {once} from "node:events";
import path from "node:path";
import {setTimeout as pausa} from "node:timers/promises";
import assert from "node:assert/strict";
import {serie,pistas,canhoes,definicao} from "./gude-serie.mjs";
import * as B from "./.local/base/blocos.js";
import {arrasto,quadro} from "./gude-quadro.mjs";
import {medir,teclas,teclas30} from "./gude-pagina.mjs";
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||"playwright-core");
const seguro=process.argv.includes("preload");
if(seguro)execFileSync("openssl",["req","-x509","-newkey","rsa:2048","-nodes","-days","1","-subj","/CN=localhost","-keyout",".local/localhost.key","-out",".local/localhost.crt"],{stdio:"ignore"});
const rapida=process.argv.includes("teclas30");
const extra=process.argv.includes("quadros"), longo=process.argv.includes("worker-longo");
const servidor=seguro?createSecureServer({key:fs.readFileSync(".local/localhost.key"),cert:fs.readFileSync(".local/localhost.crt")}):createServer();
const tipos={".html":"text/html; charset=utf-8",".js":"application/javascript; charset=utf-8",".css":"text/css",".woff2":"font/woff2",".svg":"image/svg+xml",".png":"image/png"};
const sonda={
  "editor.js":`
window.ed={abrirDefinicao,abrirTemas,fecharTemas,desfazer,refazer,girarSelecao,mostrarPainel,testar,quadro,
  get p(){return analise.pista},get blocos(){return rascunho.blocos},get historico(){return historico.length},
  get refeitos(){return refeitos.length}, selecionar(){
    const b=rascunho.blocos.find(b=>! /^(comeco|final|arco|portal|botao|porta)/.test(b.tipo)&&!BLOCOS[b.tipo].semGiro);
    marcados=new Set([b.id]);mostrarPainel();return b.id;
  }};
`,
  "externo.js":`
const quadroReal=desenharBandeirasDoTeste;desenharBandeirasDoTeste=(...args)=>{window.pintados=(window.pintados||0)+1;return quadroReal(...args)};
window.ext={aoTestar,desenharQuadroDoTeste,escolherModoDoTeste,velocidadeNoTeste,sairDoTeste,verPistaToda};
`,
  "desenho.js":`
window.des={desenharPistaPequena,criarDesenho,desenharQuadro,VISUAL_PADRAO,
  bytes(){
    if(typeof TEXTURAS_DO_PISO==="undefined")return 0;
    const telas=new Set([...TEXTURAS_DO_PISO.values(),...TEXTURAS_DO_CENARIO.values()]);
    for(const {base,manchas} of TEXTURAS_DO_TEMA.values()){telas.add(base);telas.add(manchas)}
    return [...telas].filter(Boolean).reduce((s,t)=>s+4*t.width*t.height,0);
  }};
`
};
if(extra)sonda["editor.js"]+=arrasto;
servidor.on("request",async(req,res)=>{
  const [,lado,ms,...resto]=new URL(req.url,"https://localhost").pathname.split("/");
  const arq=resto.join("/")||"index.html", f=path.resolve(".local",lado??"",arq);
  if(!f.startsWith(path.resolve(".local")+"/")||!tipos[path.extname(f)]||!fs.existsSync(f))return res.writeHead(404).end();
  let corpo=fs.readFileSync(f);
  if(!seguro&&Object.hasOwn(sonda,arq))corpo=corpo.toString()+sonda[arq];
  if(seguro&&ms!=="0")await pausa(+ms);
  if(!res.destroyed)res.writeHead(200,{"Content-Type":tipos[path.extname(f)],"Cache-Control":"no-store"}).end(corpo);
});
servidor.listen(0,"127.0.0.1");await once(servidor,"listening");
const raiz=(seguro?"https":"http")+"://127.0.0.1:"+servidor.address().port;
let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:["--single-process","--no-zygote","--disable-gpu","--disable-accelerated-2d-canvas","--disable-dev-shm-usage","--disable-background-networking"]});
  const ctx=await browser.newContext({viewport:{width:1280,height:800},deviceScaleFactor:1,ignoreHTTPSErrors:true});
  const ambiente="Chromium "+browser.version()+" sem janela, CPU, 1280x800";
  console.log(ambiente);
  if(process.argv.includes("imagens"))await (await import("./gude-imagem.mjs")).imagens(ctx,raiz,ambiente);
  const grupos=rapida?{"tecla-segurada":[...canhoes,"cima1"]}:longo?{"worker-testar":pistas}:extra?{"ima-grade":[...canhoes,"cima1"],"arrasto-reuso":canhoes}:seguro?{preload:["0","40","80"]}:{
    "miniatura-cache":canhoes,"montagem-guardada":[...canhoes,"cima1"],
    "canhao-indice":canhoes,"cores-canhao":canhoes,"desenho-cache":[...pistas,"cima1"],
    "worker-testar":pistas,"tecla-segurada":[...canhoes,"cima1"]
  };
  for(const [pr,lista] of Object.entries(grupos)){
    if(!rapida&&!longo&&!extra&&process.argv[2]&&!process.argv.slice(2).includes(pr))continue;
    for(const pista of lista)for(const base of pr==="montagem-guardada"?["base","reuso-editor"]:["base"]){
      await serie(pr,pista,async lado=>{
        const page=await ctx.newPage();
        const erros=[];page.on("pageerror",e=>erros.push(e.message));
        page.on("console",m=>{if(m.type()==="error")erros.push(m.text().slice(0,250))});
        try{
          await page.addInitScript(()=>{
            Math.random=()=>0.125;
            new MutationObserver((_,o)=>{
              if(document.querySelector(".ext-botoes button")){window.botao=performance.now();o.disconnect()}
            }).observe(document,{childList:true,subtree:true});
          });
          const atraso=seguro?pista:0;
          await page.goto(raiz+"/"+lado+"/"+atraso+"/?worker="+Number(lado==="worker-testar"),{waitUntil:"load"});
          if(seguro){
            const r=await page.evaluate(()=>{
              const js=performance.getEntriesByType("resource").filter(r=>r.name.endsWith(".js"));
              if(js.some(r=>r.nextHopProtocol!=="h2"||r.name.includes("rapier"))||new Set(js.map(r=>r.name)).size!==js.length)throw Error("módulos");
              return {botao:window.botao,modulos:js.length};
            });
            assert(r.botao>0&&r.modulos>0);assert.deepEqual(erros,[]);return r;
          }
          await page.evaluate(()=>document.fonts.ready.then(()=>true));
          const def=definicao(B,pista);
          const r=rapida?await teclas30(page,def):pr==="tecla-segurada"?await teclas(page,def):await page.evaluate(extra?quadro:medir,{pr,def,lado,longo});
          assert.deepEqual(erros,[]);
          return r;
        }finally{await page.close()}
      },{base,ambiente,rotulo:pr+(rapida?"-30":extra?"-quadro":longo?"-longo":"")});
    }
  }
}finally{await browser?.close();servidor.close()}
