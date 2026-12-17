// Mede cada isolate separadamente. O CDP inclui os buffers externos em backingStorageSize.
import assert from "node:assert/strict";
import { homedir, loadavg } from "node:os";
import { resolve } from "node:path";
import { setTimeout as esperar } from "node:timers/promises";
const { chromium } = await import(homedir()+"/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs");
const [lado, flag] = process.argv.slice(2);
const worker = flag === "1";
const browser = await chromium.launch({ headless:false, executablePath:resolve("r/chromium.sh"),
  args:["--enable-gpu","--use-gl=angle","--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE","--ozone-platform=x11","--disable-vulkan-surface"] });
const registrar = x => console.log(JSON.stringify({lado, worker, ...x}));
try {
  const root = await browser.newBrowserCDPSession();
  const { gpu } = await root.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes.glRenderer;
  assert.match(renderer,/ANGLE \(NVIDIA, Vulkan/);
  assert.equal(gpu.featureStatus["2d_canvas"],"enabled");
  registrar({renderer, chromium:browser.version()});
  const page = await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
  const erros = [];
  page.on("pageerror", e=>erros.push(e.message));
  const cdp = await page.context().newCDPSession(page);
  await page.context().route("**/*", async rota => {
    const {origin, pathname} = new URL(rota.request().url());
    if (origin !== "http://localhost" || !/^\/[a-z0-9_.\/-]+$/i.test(pathname)) return rota.abort();
    const path = pathname === "/preparar-pistas.mjs" ? resolve("preparar-pistas.mjs") : resolve(lado,pathname.slice(1));
    await rota.fulfill({path});
  });
  await page.addInitScript(()=>{ Math.random = ()=>0.125; });
  await page.goto("http://localhost/index.html?worker="+flag);
  await page.waitForFunction(()=>window.testeDoEditor && window.editorDeCima);
  async function coletar(send) {
    await send("HeapProfiler.collectGarbage");
    const {usedSize:heap,backingStorageSize:buffers} = await send("Runtime.getHeapUsage");
    assert(Number.isFinite(heap) && Number.isFinite(buffers));
    return {heap,buffers};
  }
  async function lerWorker(targetId) {
    const {sessionId} = await root.send("Target.attachToTarget",{targetId,flatten:false});
    let seq = 0;
    try {
      return await coletar(method=>new Promise((ok,falha)=>{
        const id = ++seq;
        const timer = setTimeout(()=>falha(Error(method)),10000);
        function receber(ev) {
          if (ev.sessionId !== sessionId) return;
          const m = JSON.parse(ev.message);
          if (m.id !== id) return;
          clearTimeout(timer);
          root.off("Target.receivedMessageFromTarget", receber);
          if (m.error) falha(Error(m.error.message)); else ok(m.result);
        }
        root.on("Target.receivedMessageFromTarget", receber);
        root.send("Target.sendMessageToTarget",{sessionId,message:JSON.stringify({id,method})}).catch(falha);
      }));
    } finally {await root.send("Target.detachFromTarget",{sessionId});}
  }
  async function medir(fase,n=0) {
    await esperar(350);
    for (;;) {
      while (loadavg()[0]>=10) await esperar(5000);
      const carga=loadavg()[0];
      const pagina = await coletar(method=>cdp.send(method));
      const {targetInfos} = await root.send("Target.getTargets");
      const alvos = targetInfos.filter(t=>t.type==="worker" && t.url.endsWith("/teste-worker.js"));
      assert(alvos.length<=1);
      const motor = alvos.length ? await lerWorker(alvos[0].targetId) : null;
      if (loadavg()[0]>=10) continue;
      const estado=await page.evaluate(()=>{
        const t=testeDoEditor;
        return {passos:t.sim?.passos,modo:t.modo,ativo:!!t.motor,erro:!!t.erro,blocos:editorDeCima.rascunho?.blocos.length};
      });
      assert(!estado.erro);
      assert.deepEqual(erros,[]);
      if (fase==="testar") assert(estado.ativo===worker && !!motor===worker && estado.passos>=48);
      if (lado==="opt" && ["voltar","lista"].includes(fase)) assert(!motor);
      registrar({fase,n,carga,fim:loadavg()[0],pagina,motor,estado,heap:pagina.heap+(motor?.heap??0),buffers:pagina.buffers+(motor?.buffers??0)});
      return;
    }
  }
  async function abrir(n) {
    await page.evaluate(async n=>{
      const B=await import("./blocos.js"), C=await import("./codigo.js"), {preparar}=await import("./preparar-pistas.mjs");
      const pista={...preparar(n,B),nome:"F113 "+n,jogo:"2.97"};
      document.querySelector(".ext-campo").value=C.codificar(pista,pista.autor);
      document.querySelector(".ext-abrir button").click();
      if (editorDeCima.rascunho?.blocos.length!==n) throw Error(document.querySelector(".ext-erro").textContent);
    },n);
  }
  async function sair() {
    await page.evaluate(()=>document.getElementById("ed-sair").click());
    await page.waitForFunction(()=>!editorDeCima.rascunho);
  }
  await medir("inicio");
  await abrir(200);
  await medir("editor");
  for(let n=1;n<=10;n++){
    await page.evaluate(n=>{
      document.getElementById("teste-quantas").value=200;
      document.getElementById("ed-testar").click();
      document.querySelector('[data-modo="'+(n%2?"simples":"3d")+'"]').click();
    },n);
    await page.waitForFunction(()=>testeDoEditor.sim&&!document.getElementById("teste-largar").disabled);
    await page.evaluate(()=>{
      if(testeDoEditor.pausado) document.querySelector('[data-teste="pausar"]').click();
      document.getElementById("teste-largar").click();
    });
    await page.waitForFunction(()=>testeDoEditor.sim?.largou && testeDoEditor.sim.passos>=48);
    await page.evaluate(()=>document.querySelector('[data-teste="pausar"]').click());
    await medir("testar",n);
    await page.evaluate(()=>document.getElementById("teste-voltar").click());
    await medir("voltar",n);
  }
  await sair();
  await medir("lista");
  for (const n of [40,80,120,160,200]) {
    await abrir(n);
    await medir("abrir",n);
    await sair();
    await medir("lista",n);
  }
} finally {await browser.close();}
