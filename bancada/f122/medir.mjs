import {readFileSync,writeFileSync,appendFileSync,existsSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {cpus} from "node:os";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {createServer} from "node:http";
import {chromium} from "playwright-core";
import assert from "node:assert/strict";

const raiz=resolve("../../..");
const local=(rev,file)=>resolve(raiz,rev,file);
const modulo=(rev,file)=>import(pathToFileURL(local(rev,file)));
const def=pista=>JSON.parse(execFileSync("git",["show","035ccbe6:bancada/pistas-estresse/"+pista+".json"],{windowsHide:true}));
const arquivo=process.argv[5]||"brutos.jsonl";
const gravar=o=>appendFileSync(arquivo,JSON.stringify({data:new Date(),...o})+"\n");
const anteriores=existsSync(arquivo)?readFileSync(arquivo,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse):[];
const ticks=()=>cpus().reduce(([idle,total],{times:t})=>[idle+t.idle,total+t.user+t.nice+t.sys+t.irq+t.idle],[0,0]);
const totalRodadas=Number(process.argv[6])||12;
async function rodadas(modo,pista,medir){
  for(let i=1;i<=totalRodadas;i++){
    if(anteriores.some(x=>x.modo===modo&&x.pista===pista&&x.i===i&&x.valida))continue;
    const tomadas=[];
    for(const rot of ["A","B","A2"]){
      const amostras=[];
      let inicio=ticks();
      const carga=()=>{
        const fim=ticks(),total=fim[1]-inicio[1];
        if(total>=1000){
          amostras.push(+(100*(1-(fim[0]-inicio[0])/total)).toFixed(2));
          inicio=fim;
        }
      };
      const valores=await medir(rot==="B",carga);
      carga();
      assert(amostras.length);
      tomadas.push({rot,amostras,...valores});
    }
    const pico=Math.max(...tomadas.flatMap(t=>t.amostras));
    const valida=pico<=30;
    gravar({modo,pista,i,tomadas,pico,valida});
    console.log(modo,pista,i,pico,valida);
    if(!valida){await new Promise(ok=>setTimeout(ok,1500));i--;}
  }
}
gravar({cpu:cpus()[0].model,node:process.version,modo:process.argv[2],...(process.argv[4]?{alvos:[process.argv[3],process.argv[4]]}:{})});
if(process.argv[2]==="F118"){
  const base="77b641c",cand="06640f4";
  const B=await modulo(base,"blocos.js");
  const R=(await modulo(base,"rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const mods=[];
  for(const rev of [base,cand]){
    const src=readFileSync(local(rev,"fisica.js"),"utf8");
    const ponto="function montarCelulas(sim) {";
    assert(src.includes(ponto));
    writeFileSync(local(rev,"instrumentada.mjs"),src.replace(ponto,`
      export let grade;
      function montarCelulas(sim){
        const t=performance.now();
        const resultado=original(sim);
        grade=performance.now()-t;
        return resultado;
      }
      function original(sim) {`));
    mods.push(await modulo(rev,"instrumentada.mjs"));
  }
  for(const nome of ["maratona","tudo-caro","longa"]){
    const {pista,ok}=B.montarPista(nome==="maratona"?B.PISTAS_OFICIAIS.cima4:def(nome),{quantas:1000});
    assert(ok);
    function criar(F){
      const t=performance.now(),sim=F.criarMundo(R,pista),mundo=performance.now()-t;
      assert(sim.celulas&&F.grade>0);
      F.liberar(sim);
      return {mundo,grade:F.grade};
    }
    for(let j=0;j<3;j++)for(const F of mods)criar(F);
    await rodadas("F118",nome,(b,carga)=>{
      global.gc();
      const tempos=Array.from({length:3},()=>{const r=criar(mods[+b]);carga();return r});
      return {tempos};
    });
  }
}
if(process.argv[2]==="F117"){
  const alvos=[process.argv[3]||"d0b95ec",process.argv[4]||"5ac40ee"];
  const server=createServer((req,res)=>{
    if(req.url==="/")return res.setHeader("Content-Type","text/html").end('<!doctype html><body style="margin:0"><canvas width="1280" height="720"></canvas>');
    const m=req.url.match(/^\/([^/]+)\/([\w.-]+\.js)$/);
    if(!m||!alvos.includes(m[1]))return res.writeHead(404).end();
    try{res.setHeader("Content-Type","text/javascript").end(readFileSync(local(m[1],m[2])))}
    catch{res.writeHead(404).end()}
  });
  await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
  let browser;
  try{
    browser=await chromium.launch({headless:true,channel:"msedge",args:["--enable-gpu","--use-gl=angle","--use-angle=d3d11","--force_high_performance_gpu"]});
    const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
    const renderer=gpu.auxAttributes.glRenderer,canvas=gpu.featureStatus["2d_canvas"],raster=gpu.featureStatus.rasterization;
    console.log(renderer,canvas,raster);
    assert.match(renderer,/NVIDIA/);
    assert.equal(canvas,"enabled");
    assert.equal(raster,"enabled");
    gravar({renderer,canvas,raster,taxa:4,versao:browser.version()});
    for(const pista of ["canhoes-198","tudo-caro"]){
      const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
      await page.goto("http://127.0.0.1:"+server.address().port);
      const entrada=def(pista);
    const info=await page.evaluate(async({def,alvos})=>{
      const B=await import("/"+alvos[0]+"/blocos.js");
      const {pista,ok,erros}=B.montarPista(def,{quantas:1000});
      if(!ok)throw Error(JSON.stringify(erros));
      const mods={};
      for(const nome of alvos) mods[nome]=await import("/"+nome+"/desenho.js");
      const [x,y]=pista.canhoes[0].de;
      const ctx=document.querySelector("canvas").getContext("2d");
      const bolinhas=Array.from({length:1000},(_,id)=>({id,x:x+id%20*20,y:y+Math.floor(id%100/20)*20,skin:id%5+1,g:0,ag:0,viva:id<100}));
      for(const b of bolinhas){b.ax=b.x;b.ay=b.y;}
      const sim={bolinhas,chegaram:[],sairam:[],pedacos:[],rotores:[],porteira:false,passos:1500,largou:true,tempo:25,
        quedas:bolinhas.slice(100).map(b=>({id:b.id,x:b.x,y:b.y,vx:20,vy:10,frente:false,passo:b.id<988?b.id:1500-(999-b.id)*4}))};
      let m,d;
      window.iniciar=nome=>{
        if(d)m.liberarDesenho(d);
        for(const c of pista.canhoes) delete c.ateAsParedes2;
        m=mods[nome];d=m.criarDesenho(pista,{tema:pista.tema});d.numerosDosBotoes=true;
      };
      window.desenhar=async n=>{
        const tempos=[];
        for(let i=0;i<n;i++){
          await new Promise(requestAnimationFrame);
          const cam={x,y,zoom:i%2?.42:.65};
          const inicio=performance.now();
          m.desenharQuadro(d,ctx,cam,1280,720,1,sim,.5,25000);
          tempos.push(performance.now()-inicio);
        }
        if(!pista.canhoes.every(c=>c.ateAsParedes2))throw Error("canhão sem consulta");
        return tempos;
      };
      return {canhoes:pista.canhoes.length,paredes:pista.paredes.length,pisos:pista.pisos.length,x,y};
    },{def:entrada,alvos});

      gravar({pista,...info});
      const cdp=await page.context().newCDPSession(page);
      for(const nome of alvos)await page.evaluate(async nome=>{iniciar(nome);await desenhar(4)},nome);
      await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});
      await rodadas("F117",pista,async(b,carga)=>{
        await page.evaluate(nome=>iniciar(nome),alvos[+b]);
        await cdp.send("HeapProfiler.collectGarbage");
        const [primeiro]=await page.evaluate(()=>desenhar(1));
        carga();
        const regime=await page.evaluate(()=>desenhar(14));
        carga();
        return {primeiro,regime};
      });
      await page.close();
    }
  }finally{await browser?.close();server.close()}
}
