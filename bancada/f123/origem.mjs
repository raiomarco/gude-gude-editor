import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { loadavg, homedir } from "node:os";
import path from "node:path";
const [repo0, perfil, id] = process.argv.slice(2);
const repo = path.resolve(repo0);
const { chromium } = await import(homedir() + "/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const MIME = { ".js": "text/javascript", ".html": "text/html", ".json": "application/json" };
const server = createServer((req, res) => {
  const u = req.url.split("?")[0];
  if (u === "/") return res.setHeader("Content-Type", "text/html").end('<!doctype html><body style="margin:0"><canvas id=c width="1280" height="720"></canvas>');
  if (u === "/pista.json") return res.setHeader("Content-Type", "application/json").end(readFileSync(repo+"/../pistas/"+id+".json"));
  if(u.startsWith("/cand/"))return res.setHeader("Content-Type","text/javascript").end(readFileSync(repo+"/.."+u));
  const f = path.join(repo, u);
  if (!f.startsWith(repo) || !existsSync(f)) return res.writeHead(404).end();
  res.setHeader("Content-Type", MIME[path.extname(f)] || "application/octet-stream").end(readFileSync(f));
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const rtx = perfil === "rtx";
const args = rtx ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
  : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
const browser = await chromium.launch({ headless: false, executablePath: process.env.F73_LAUNCHER, args: [...args, "--ozone-platform=x11", "--window-size=1366,800", "--no-sandbox"] });
const {gpu}=await (await browser.newBrowserCDPSession()).send("SystemInfo.getInfo");
if(!(rtx?/RTX 4090/:/SwiftShader/).test(gpu.auxAttributes.glRenderer)||gpu.featureStatus["2d_canvas"]!==(rtx?"enabled":"disabled_software"))throw Error("perfil");
const maquina=()=>({hora:new Date().toISOString(),load1:loadavg()[0],MHz:readFileSync("/proc/cpuinfo","utf8").match(/^cpu MHz.*$/gm).slice(8,16).map(s=>Number(s.split(":")[1]))});
const page=await browser.newPage();
await page.goto("http://127.0.0.1:"+server.address().port+"/");
const inicio=maquina();
const dados=await page.evaluate(async id=>{
  const B=await import("/blocos.js"), D=await import("/desenho.js");
  const def=B.PISTAS_OFICIAIS[id]??await (await fetch("/pista.json")).json();
  const {pista}=B.montarPista(def,{quantas:1000});
  const {caixa,pisos,paredes,obstaculos,postes}=pista;
  const visual=D.VISUAL_PADRAO;
  const hash=async c=>new Uint8Array(await crypto.subtle.digest("SHA-256",c.getContext("2d").getImageData(0,0,c.width,c.height).data)).toHex();
  const base=await hash(D.criarDesenho(pista,{tema:pista.tema}).sombrasDoPiso.canvas);
  const S=await import("/cand/sombras.js");
  const dom=await hash(S.sombrasDoPiso(pista,visual).canvas);
  const variantes=[];
  for(const tipo of ["novo","transferido","vinculado"]){
    const w=new Worker("/cand/diagnostico.js",{type:"module"});
    const destino=tipo==="novo"?null:tipo==="transferido"?new OffscreenCanvas(1,1):document.createElement("canvas").transferControlToOffscreen();
    const r=await new Promise((ok,erro)=>{w.onerror=e=>erro(Error(e.message));w.onmessage=e=>ok(e.data);w.postMessage({pista:{caixa,pisos,paredes,obstaculos,postes},visual,destino},destino?[destino]:[]);});
    const c=document.createElement("canvas");c.width=r.bitmap.width;c.height=r.bitmap.height;
    c.getContext("2d").drawImage(r.bitmap,0,0);
    variantes.push({tipo,worker:r.hash,copia:await hash(c)});
    r.bitmap.close();w.terminate();
  }
  return {base,dom,variantes};
},id);
console.log(JSON.stringify({versao:browser.version(),renderer:gpu.auxAttributes.glRenderer,raster:gpu.featureStatus.rasterization,canvas:gpu.featureStatus["2d_canvas"],perfil,id,inicio,...dados,fim:maquina()}));
await browser.close();server.close();
