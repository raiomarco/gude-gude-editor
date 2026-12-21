// Relógio real. O último argumento define a taxa CDP da página.
import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { loadavg, homedir } from "node:os";
import path from "node:path";
const [repo0, perfil, id, tomada, cpuTaxa = "4"] = process.argv.slice(2);
const repo = path.resolve(repo0);
const { chromium } = await import(homedir() + "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const MIME = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
const server = createServer((req, res) => {
  const u = req.url.split("?")[0];
  if (u === "/") return res.setHeader("Content-Type", "text/html").end('<!doctype html><body style="margin:0"><canvas id=c width="1280" height="720"></canvas>');
  if (u === "/pista.json") return res.setHeader("Content-Type", "application/json").end(readFileSync(new URL(`../pistas/${id}.json`, import.meta.url)));
  const f = path.join(repo, u);
  if (!f.startsWith(repo) || !existsSync(f)) return res.writeHead(404).end();
  if(u==="/editor.js")return res.setHeader("Content-Type","text/javascript").end(readFileSync(f,"utf8")+"\nwindow.abrir120=abrirDefinicao;");
  if(u==="/desenho.js")return res.setHeader("Content-Type","text/javascript").end(readFileSync(f,"utf8")
    .replace("const sb = d.sombrasDoPiso;", "$& window.camada123=sb.canvas;"));
  if(u==="/externo.js")return res.setHeader("Content-Type","text/javascript").end(readFileSync(f,"utf8")
    .replace("function aoTestar(def, aoVoltar) {","$& window.marca120('entrada');")
    .replace("teste.def = def;","window.marca120('montada'); $&")
    .replace("const sim = criarSimulacao","window.marca120('iniciaSim'); $&")
    .replace("trabalho.avancar();","window.marca120('fatia'+(++window.fatias)); $& if(trabalho.pronta)window.marca120('pronta');")
    .replace("const motor = abrirMotorDoTeste","window.marca120('iniciaSim'); $&")
    .replace("teste.sim = sim;","window.marca120('fimSim'); $&")
    .replace("if (!teste.desenho) teste.desenho = criarDesenho","window.marca120('inicia3d'); $&")
    .replace("desenharQuadro(teste.desenho,","window.marca120('preparado'); $&")
    .replace(/desenharBandeirasDoTeste\(sim, dpr(, cam)?\);/,"$& window.fim120(teste,ctx);"));
  res.setHeader("Content-Type", MIME[path.extname(f)] || "application/octet-stream").end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const rtx = perfil === "rtx";
const args = rtx ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
  : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
const browser = await chromium.launch({ headless: false, executablePath: process.env.F73_LAUNCHER, args: [...args, "--ozone-platform=x11", "--window-size=1366,800", "--no-sandbox"] });
const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
if(!/SwiftShader/i.test(gpu.auxAttributes.glRenderer)||gpu.featureStatus["2d_canvas"]!=="disabled_software")throw Error("perfil");
const maquina=()=>({hora:new Date().toISOString(),load1:loadavg()[0],MHz:readFileSync("/proc/cpuinfo","utf8").match(/^cpu MHz.*$/gm).slice(8,16).map(s=>Number(s.split(":")[1]))});
const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
const origem="http://127.0.0.1:"+server.address().port;
await page.route("**/*",r=>new URL(r.request().url()).origin===origem?r.continue():r.abort());
const worker=repo0.endsWith("worker");
await page.goto(origem+"/index.html"+(worker?"?worker=1":""));
page.on("pageerror",e=>console.error(e.message));
await page.evaluate(async()=>{
  await document.fonts.ready;
  window.abrir120(await (await fetch("/pista.json")).json());
  document.querySelector('[data-modo="3d"]').click();
  document.getElementById("teste-quantas").value=200;
  Math.random=()=>(123456789-100000000+.25)/4194967295;
  await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));
});
const cdp=await page.context().newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate",{rate:Number(cpuTaxa)});
const inicio=maquina();
const dados=await page.evaluate(()=>new Promise((ok,erro)=>{
  const marcas={},ini=performance.now();
  window.marca120=k=>marcas[k]=performance.now()-ini;
  window.fatias=0;
  const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage;
  proto.drawImage=function(...args){
    if(window.camada123 && args[0]===window.camada123 && !marcas.copiada){
      marca120("copia");const r=draw.apply(this,args);marca120("copiada");return r;
    }
    return draw.apply(this,args);
  };
  window.fim120=(teste,ctx)=>{
    if(teste.modo!=="3d" || !teste.desenho)return erro(Error("3D"));
    marca120("fim3d");
    ctx.getImageData(0,0,1,1);
    marca120("lido");
    teste.rodando=false;
    requestAnimationFrame(()=>{marca120("rafSeguinte");ok({marcas,usouWorker:!!teste.motor,fatias,cam:teste.cam,bolinhas:teste.sim.bolinhas.length});});
  };
  document.getElementById("ed-testar").click();
  if(!window.testeDoEditor.rodando)erro(Error("recusa"));
  setTimeout(()=>erro(Error("tempo")),180000);
}));
if(worker!==dados.usouWorker || !dados.marcas.copiada)throw Error(JSON.stringify(dados));
console.log(JSON.stringify({repo:repo0,id,tomada,cpuTaxa,versao:browser.version(),renderer:gpu.auxAttributes.glRenderer,inicio,...dados,fim:maquina()}));
await browser.close();server.close();
