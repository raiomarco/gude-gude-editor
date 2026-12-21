// Cancela tarefas durante uma carga controlada do Rapier.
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
  if(u==="/externo.js")return res.setHeader("Content-Type","text/javascript").end(readFileSync(f,"utf8").replace("trabalho.avancar();","$& window.etapas++;")+"\nwindow.progresso=()=>!!sombrasPendentes;");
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
const erros=[];
page.on("pageerror",e=>erros.push(e.message));
let liberar;
const espera=new Promise(ok=>liberar=ok);
await page.route("**/rapier2d-*",async r=>{await espera; await r.continue()});
await page.goto(origem+"/index.html");
const dados=await page.evaluate(async()=>{
  window.etapas=0;
  const click=s=>document.querySelector(s).click();
  const ate=async cond=>{
    const inicio=performance.now();
    while(!cond()){
      if(performance.now()-inicio>15000)throw Error("Tempo");
      await new Promise(ok=>setTimeout(ok,5));
    }
  };
  const esperar=()=>new Promise(ok=>setTimeout(ok,100));
  const checar=(cond,msg)=>{if(!cond)throw Error(msg)};
  abrir120(await (await fetch("/pista.json")).json());
  click("#ed-testar");
  await esperar();
  checar(testeDoEditor.rodando&&!progresso()&&etapas===0,"2D");
  click('[data-modo="3d"]');
  await ate(()=>etapas>0);
  click('[data-modo="simples"]');
  const troca=etapas;
  await esperar();
  checar(!progresso()&&etapas===troca,"Troca");
  click('[data-modo="3d"]');
  await ate(()=>etapas>troca);
  click("#teste-voltar");
  const volta=etapas;
  await esperar();
  checar(!testeDoEditor.rodando&&!progresso()&&etapas===volta,"Voltar");
  click("#ed-testar");
  await ate(()=>etapas>volta);
  const reabertura=etapas;
  click("#teste-voltar");
  await esperar();
  checar(!progresso()&&etapas===reabertura,"Reabrir");
  return {troca,volta,reabertura};
});
liberar();
await page.waitForTimeout(500);
if(erros.length)throw Error(erros.join());
console.log(JSON.stringify({dados,erros,perfil,id,versao:browser.version()}));
await browser.close();server.close();
