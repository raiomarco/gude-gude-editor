import {imagem,gancho} from "./imagem.mjs";
const visual=process.env.IMAGEM==="1";
// F109b (ganho.mjs): servidor local, Chromium e relógio real, aqui em headless.
import {createServer} from "node:http";
import {readFileSync, appendFileSync, existsSync} from "node:fs";
import {loadavg, homedir} from "node:os";
import assert from "node:assert/strict";
const {chromium} = await import(homedir()+"/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const [dir,arquivo,repeticoes,...versoes]=process.argv.slice(2);
const feitas=!visual&&existsSync(arquivo)?readFileSync(arquivo,"utf8").trim().split("\n").filter(Boolean).map(JSON.parse):[];
const marca = `const marcar125 = nome => {
  const vistas = globalThis.vistas125 ??= new Set();
  if (!vistas.has(nome)) {
    vistas.add(nome);
    console.log("F125",nome,performance.timeOrigin+performance.now(),typeof document==="undefined"?"worker":"pagina");
  }
};\n`;
function instrumentar(nome,s) {
  if(nome==="editor.js") return s.replace("function recado(texto, tipo = \"ok\") {", "$& console.log(texto);")+`
    window.abrir125=(def,cp)=>{
      abrirDefinicao(def);
      if(cp){
        const b=analise.pista.blocos.find(b=>b.tipo==="reta") || analise.pista.blocos[1];
        const [wx,wy]=pontoDaBandeiraNaPeca(b.id);
        const T=transformacao(blocoPorId(b.id)), dx=wx-T.x,dy=wy-T.y;
        rascunho.checkpoints=[{bloco:b.id,x:dx*Math.cos(T.angulo)+dy*Math.sin(T.angulo),y:dy*Math.cos(T.angulo)-dx*Math.sin(T.angulo)}];
      }
    };`;
  if(nome==="externo.js") return marca+s
    .replace("function aoTestar(def, aoVoltar) {",'$& marcar125("analise");')
    .replace("function recomecar(manterCamera = false) {",'$& marcar125("recomecar");')
    .replace("teste.ultimo = performance.now();",'$& marcar125(noCheckpoint()?"checkpoint":"inicio");')
    .replace("desenharBandeirasDoTeste(SIM_VAZIO, dpr);",'$& marcar125("vazio");')
    .replace(/\n( +)desenharBandeirasDoTeste\(sim, dpr(, cam)?\);/,'$& marcar125("bolinhas");')
    .replace("function quadro(agora) {",'$& if(teste.sim) marcar125("raf");')
    .replace('$("teste-largar").disabled = false;',visual?"$& capturar125();":"$&")
    +`\nwindow.marcar125=marcar125;`+(visual?gancho:"");
  if(nome==="fisica.js") return marca+s
    .replace(/function criarMundo[^\n]+/,'$& marcar125("mundo");')
    .replace("sim.celulas = montarCelulas(sim);",'marcar125("grade"); $& marcar125("fimGrade");')
    .replace("sim.celulas = montarCelulas(sim, adiarCelulas);",'marcar125("grade"); $& if(!sim.completarCelulas) marcar125("fimGrade");')
    .replace("sim.completarCelulas = (pausar) => {",'$& marcar125("fatia");')
    .replace("sim.celulas = grade;",'$& marcar125("fimGrade");')
    .replace(/function colocarBolinhas[^\n]+/,'$& marcar125("fimMundo");')
    .replace('function passo(sim) {','$& marcar125("passo");')
    .replace('function largar(sim) {','$& marcar125("largou");');
  return s;
}
const server=createServer((req,res)=>{
  const [,v,n]=req.url.match(/^\/(\w+)\/([\w.-]+\.(?:js|html))/)||[];
  if(!versoes.includes(v)||!n) return res.writeHead(404).end();
  res.setHeader("Content-Type",n.endsWith("js")?"text/javascript":"text/html; charset=utf-8");
  res.end(instrumentar(n,readFileSync(dir+"/"+v+"/"+n,"utf8")));
});
await new Promise(ok=>server.listen(0,"127.0.0.1",ok));
let browser;
try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||homedir()+"/.cache/ms-playwright/chromium_headless_shell-1254/chrome-headless-shell-linux64/chrome-headless-shell",args:["--disable-gpu","--disable-accelerated-2d-canvas","--disable-gpu-rasterization"]});
  if(visual)await imagem(browser,"http://127.0.0.1:"+server.address().port,arquivo,versoes,JSON.parse(readFileSync(dir+"/ref/bancada/pistas-estresse/tudo-caro.json")));
  else for(let i=0;i<+repeticoes;i++) for(const pista of ["cima1","tudo-caro"])
  for(const cp of (i===0?[false,true]:[true])) for(const modo of ["simples","3d"])
  for(const v of i%2?[...versoes].reverse():versoes){
    if(feitas.some(r=>r.v===v&&r.pista===pista&&r.modo===modo&&r.cp===cp&&r.i===i))continue;
    const load=loadavg()[0];
    assert(load<=60);
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    const t={},threads={};
    page.on("console",m=>{
      if(m.type()==="error"&&!m.text().includes("resource"))console.error(m.text());
      if(m.type()==="log"&&!m.text().startsWith("F125")) console.error(m.text()); const [prefix,k,x,thread]=m.text().split(" ");
      if(prefix==="F125"){ t[k]=+x; threads[k]=thread; }
    });
    page.on("pageerror",console.error);
    const url="http://127.0.0.1:"+server.address().port+"/"+v+"/index.html"+(v==="worker"?"?worker=1":"");
    try{await page.goto(url)}catch(e){
      if(!String(e).includes("ERR_NETWORK_CHANGED"))throw e;
      await page.goto(url);
    }
    const def=pista.startsWith("cima")?null:JSON.parse(readFileSync(dir+"/ref/bancada/pistas-estresse/tudo-caro.json"));
    await page.evaluate(async({def,cp,modo,pista})=>{
      abrir125(def||(await import("./blocos.js")).PISTAS_OFICIAIS[pista],cp);
      document.querySelector('[data-modo="'+modo+'"]').click();
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      document.querySelector("#ed-testar").addEventListener("click",()=>marcar125("clique"),true);
      document.querySelector("#ed-testar").click();
    },{def,cp,modo,pista});
    const espera=async k=>{
      const limite=Date.now()+120000;
      while(!t[k]&&Date.now()<limite)await new Promise(ok=>setTimeout(ok,10));
      assert(t[k],JSON.stringify(t));
    };
    await espera("bolinhas");
    if(cp){
      await page.waitForTimeout(1500);
      assert(!t.passo);
      await page.evaluate(()=>{marcar125("largar"); document.querySelector("#teste-largar").click()});
    }
    await espera("passo");
    assert(t[cp?"checkpoint":"inicio"]&&t.fimMundo);
    assert.equal(threads.passo,v==="worker"?"worker":"pagina");
    assert(t.fimGrade<=t.passo);
    const ms=Object.fromEntries(Object.entries(t).map(([k,x])=>[k,+(x-t.clique).toFixed(2)]));
    const linha={v,pista,cp,modo,i,load,chrome:browser.version(),ms,threads};
    appendFileSync(arquivo,JSON.stringify(linha)+"\n");
    console.log(v,pista,cp,modo,JSON.stringify(ms));
    await page.close();
  }
}finally{await browser?.close();server.close()}
