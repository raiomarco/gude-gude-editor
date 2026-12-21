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
  const tempos=[];
  async function pintar(modulo,modo){
    const t=performance.now(), p=pista;
    let d,c;
    if(modulo){d=modulo.criarDesenho(p,{tema:pista.tema});c=d.sombrasDoPiso.canvas;}else{
      const w=new Worker("/cand/sombras-no-worker.js",{type:"module"});
      const {caixa,pisos,paredes,obstaculos,postes}=p;
      const bitmap=await new Promise((ok,erro)=>{w.onerror=e=>erro(Error(e.message));w.onmessage=e=>ok(e.data.canvas);w.postMessage({pista:{caixa,pisos,paredes,obstaculos,postes},visual:D.VISUAL_PADRAO});});
      w.terminate();c=document.createElement("canvas");c.width=bitmap.width;c.height=bitmap.height;c.getContext("2d").drawImage(bitmap,0,0);bitmap.close();
    }
    const t1=performance.now(), dados=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
    const t2=performance.now();
    tempos.push({modo,criar:t1-t,ler:t2-t1,width:c.width,height:c.height});
    if(d) modulo.liberarDesenho(d);
    return dados;
  }
  const base=await pintar(D,"base"),aa=await pintar(D,"segunda"),cand=await pintar(null,"worker");
  function comparar(x,y){
    if(x.length!==y.length)throw Error("dimensoes");
    let pixels=0,k=-1;
    for(let i=0;i<x.length;i+=4)if(x[i]!==y[i]||x[i+1]!==y[i+1]||x[i+2]!==y[i+2]||x[i+3]!==y[i+3]){
      if(k<0)k=i;pixels++;
    }
    return {pixels,primeiro:k<0?null:[k/4%tempos[0].width,Math.floor(k/4/tempos[0].width),x[k+3],y[k+3]]};
  }
  const diferencas=[comparar(base,aa),comparar(base,cand),comparar(aa,cand)];

  const hashes=await Promise.all([base,aa,cand].map(async b=>new Uint8Array(await crypto.subtle.digest("SHA-256",b)).toHex()));
  return {pedras:pista.obstaculos.length,bytes:base.length,tempos,diferencas,hashes};
},id);
console.log(JSON.stringify({versao:browser.version(),renderer:gpu.auxAttributes.glRenderer,raster:gpu.featureStatus.rasterization,canvas:gpu.featureStatus["2d_canvas"],perfil,id,inicio,...dados,fim:maquina()}));
await browser.close();server.close();
