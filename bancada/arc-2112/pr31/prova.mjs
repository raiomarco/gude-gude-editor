import { readFileSync, appendFileSync, existsSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { homedir, loadavg } from "node:os";
import { setTimeout as esperar } from "node:timers/promises";
import assert from "node:assert/strict";
import { pathToFileURL, fileURLToPath } from 'node:url';
const {chromium} = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE).href);
const [modo, arquivo, rodadas, filtro] = process.argv.slice(2);
if(process.env.ARC_ENSAIO==='0' && modo==='ganho' && filtro==='cima4' && existsSync(new URL('../pr33/repeticao-pendente.flag',import.meta.url))) {
  writeFileSync(new URL('../bateria-ajustes/reiniciar-limite.flag',import.meta.url),'reinício planejado para repetir trios contaminados');
  console.error('REPETICAO_PENDENTE: reiniciar entre blocos antes do PR 31.');
  process.exit(76);
}
assert(["imagem","ganho","partida"].includes(modo) && arquivo);
const refs = {A:"d0b95eca", "A'":"d0b95eca", B:"6ab486ac"};
const ler = caminho => readFileSync(new URL(caminho,import.meta.url),"utf8");
const pistas = (modo === 'partida' ? ["tudo-caro","canhoes-198"] : ["tudo-caro","cima4","canhoes-198"]).filter(id => !filtro || filtro === id);
const recursos = new Map();
function obter(ref,nome) {
  const chave = (nome==="editor.js" ? ref : refs.A)+":"+nome;
  if (!recursos.has(chave)) {
    let body = execFileSync("git",["show",chave],{maxBuffer:32*1024*1024,windowsHide:true,stdio:["ignore","pipe","ignore"]});
    if (nome==="editor.js") {
      body = body.toString('utf8');
      if (modo === 'partida') body = body.replace('function conferirCampo(an) {','function conferirCampo(an) { if (window.__arcLiberarCampo) { an.erros = an.erros.filter((e) => !e.campo); an.foraDoCampo = new Set(); an.ok = an.erros.length === 0; return; }');
      body += "\n"+ler("./editor-prova.js")+"\nwindow.__arcAbrirDefinicao = abrirDefinicao;";
    }
    if (nome==='externo.js' && modo==='partida') {
      body=body.toString('utf8');
      const trecho='    desenharBandeirasDoTeste(sim, dpr);';
      assert(body.includes(trecho));
      body=body.replace(trecho,trecho+'\n    if (window.__arcClique != null && window.__arcPrimeiroQuadro == null && sim.bolinhas.length) window.__arcPrimeiroQuadro = performance.now() - window.__arcClique;');
    }
    recursos.set(chave,body);
  }
  return recursos.get(chave);
}
async function tomada(id,lado,grupo,trio) {
  const carga = JSON.parse(execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/ambiente.ps1',import.meta.url)),'-Raiz',String(process.pid)],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','inherit']}));
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM || "/usr/bin/chromium",
    headless:true,
    args:["--disable-gpu","--disable-accelerated-2d-canvas","--disable-gpu-rasterization"]});
  try {
    execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
    const cdp=await browser.newBrowserCDPSession(); const {gpu}=await cdp.send('SystemInfo.getInfo');
    assert.equal(gpu.featureStatus?.['2d_canvas'],'disabled_software','Canvas por software esperado no roteiro F137');
    const page = await browser.newPage({viewport:{width:1280,height:900},deviceScaleFactor:1});
    page.on("pageerror",e=>console.error(e));
    await page.route("**/*",route=>{
      const u = new URL(route.request().url());
      if (u.origin!=="http://localhost") return route.abort();
      const nome = u.pathname.slice(1);
      try {
        const body = obter(refs[lado],nome);
        const contentType = ({html:"text/html",js:"text/javascript",css:"text/css",woff2:"font/woff2"})[nome.split(".").pop()];
        return route.fulfill({body,contentType});
      } catch { return route.fulfill({status:404}); }
    });
    await page.addInitScript(()=>{ Math.random=()=>0.37137; });
    await page.goto("http://localhost/index.html");
    execFileSync('pwsh',['-NoProfile','-NonInteractive','-File',fileURLToPath(new URL('../m139/verificar-processos.ps1',import.meta.url)),'-Raiz',String(process.pid)],{windowsHide:true,stdio:'inherit'});
    const def = id==="cima4" ? null : JSON.parse(ler("../pistas-estresse/"+id+".json"));
    let resultado;
    let inicioMedida;
    if (modo === 'partida') {
      await page.evaluate(async (def)=>{
        await document.fonts.ready; window.__arcLiberarCampo=true; window.__arcAbrirDefinicao(def);
        window.__arcClique=null; window.__arcPrimeiroQuadro=null;
        document.querySelector('#ed-testar').addEventListener('click',()=>{window.__arcClique=performance.now();},{capture:true,once:true});
      }, def);
      inicioMedida=new Date().toISOString();
      await page.click('#ed-testar');
      await page.waitForFunction(()=>window.__arcPrimeiroQuadro != null,null,{timeout:120000});
      resultado={primeiroQuadroComBolinhasMs:await page.evaluate(()=>window.__arcPrimeiroQuadro)};
    } else { inicioMedida=new Date().toISOString(); resultado = await page.evaluate(async ({def,imagem})=>{
      const B = await import("./blocos.js");
      await document.fonts.ready;
      return window.f137(def || B.PISTAS_OFICIAIS.cima4,imagem);
    },{def,imagem:modo==="imagem"}); }
    const fimMedida=new Date().toISOString();
    appendFileSync(arquivo,JSON.stringify({id,lado,grupo,trio,...carga,inicioMedida,fimMedida,renderer:gpu.auxAttributes?.glRenderer,canvas:gpu.featureStatus?.['2d_canvas'],resultado})+"\n");
    console.log(id,lado,grupo,trio,carga,modo==="imagem"?[resultado.length,resultado[0].n]:resultado);
  } finally { await browser.close(); }
}
const trioInicial=Number(process.env.ARC_TRIO_INICIO || 1);
for (const id of pistas) for(let t=trioInicial;t<trioInicial+Number(rodadas || (modo !== 'partida' && id === 'cima4' ? 15 : 7));t++) {
  for(const lado of (t%2?["A","B","A'"]:["A'","B","A"])) await tomada(id,lado,'PR31',t);
}
