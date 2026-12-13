import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { chromium } from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";

const [t, perfil, etapa] = process.argv.slice(2);
const { conferirRenderer } = await import(t + "/renderer.mjs");
const pistas = JSON.parse(readFileSync(t + "/checkpoints/pistas.json"));
const log = obj => console.log(JSON.stringify(obj));
const mime = {js:"text/javascript", html:"text/html", svg:"image/svg+xml", css:"text/css"};
const servidor = createServer((req, res) => {
  try {
    const [, lado, ...partes] = new URL(req.url, "http://127.0.0.1").pathname.split("/");
    assert(["base","candidata"].includes(lado) && partes.every(p => /^[\w.-]+$/.test(p) && p !== ".."));
    const nome = partes.join("/");
    let dados = readFileSync(join(t,lado,nome));
    if (nome === "externo.js") {
      dados = dados.toString().replace(/^ +\$\("teste-tempo"\)\.textContent = .+;$/m, "$&\n  window.f98Quadro?.(sim);");
      dados += "\nwindow.f98 = { aoTestar, recomecar, sairDoTeste };";
    }
    if (nome === "editor.js") dados = dados.toString() + "\nwindow.f98Abrir = abrirDefinicao; window.f98Marcar = p => soltarBandeira(...paraTela(...p));";
    if (nome === "blocos.js" && etapa === "ganho") {
      dados = dados.toString().replace("export const TAMANHO_DO_CAMPO = 32000;", "export const TAMANHO_DO_CAMPO = 64000;");
    }
    if (nome === "fisica.js") dados = dados.toString().replace("export function prepararPista(pista) {",
      "$&\n  if (typeof window === 'object') window.f98Preparos++;");
    if (nome === "fisica.js" && etapa === "ganho") dados = dados.replace("export function prepararPista(pista) {", `
      export function prepararPista(pista) {
        if (typeof window !== "object") return prepararF98(pista);
        const inicio = performance.now();
        try { return prepararF98(pista); }
        finally { window.f98Tempo += performance.now()-inicio; }
      }
      function prepararF98(pista) {`);
    res.setHeader("content-type",mime[nome.split(".").at(-1)] ?? "application/octet-stream").end(dados);
  } catch { res.writeHead(404).end(); }
});
await new Promise(ok => servidor.listen(0,"127.0.0.1",ok));
const origem = "http://127.0.0.1:" + servidor.address().port;
const rtx = perfil === "a";
const flags = rtx ? ["--enable-gpu","--use-gl=angle","--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE","--disable-vulkan-surface"] :
  ["--enable-gpu","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-gpu-rasterization","--disable-accelerated-2d-canvas"];
const browser = await chromium.launch({headless:false,executablePath:t+"/chromium.sh",
  args:["--ozone-platform=x11","--window-size=1366,800","--no-proxy-server",...flags]});

async function abrir(lado,worker,falha) {
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  const erros = [];
  page.on("pageerror", e=>erros.push(e.message));
  const cd = await page.context().newCDPSession(page);
  if (etapa === "ganho") await cd.send("Emulation.setCPUThrottlingRate",{rate:4});
  await page.context().route("**/*", r=>r.request().url().startsWith(origem + "/") ? r.continue() : r.abort());
  await page.addInitScript(({falha,etapa})=>{
    window.f98Preparos = 0;
    window.f98Tempo = 0;
    window.envios = [];
    Math.random = () => (123456789 - 100000000 + .25) / 4194967295;
    if (etapa === "sonda") window.requestAnimationFrame = ()=>1;
    const enviar = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function(m,...resto) {
      window.envios.push({acao:m.acao, preparo:window.f98Preparos, tempo:performance.now(), pista:!!m.pista});
      if (m.acao === "criar" && falha === "erro") throw Error("falha de envio induzida");
      if (m.acao === "criar" && falha === "prazo") {
        this.dispatchEvent(new MessageEvent("message",{data:{acao:"iniciou",rodada:m.rodada}}));
        return;
      }
      return enviar.call(this,m,...resto);
    };
  },{falha,etapa});
  await page.goto(origem+"/"+lado+"/index.html"+(worker ? "?worker=1":""));
  await page.waitForFunction(()=>window.f98,null,{polling:25});
  return {page,cd,erros};
}

async function sonda() {
  const referencia = new Map();
  for (const [lado,worker,falha] of [["base",false],["candidata",false],["candidata",true],["candidata",true,"erro"],["candidata",true,"prazo"]]) {
    const {page,erros} = await abrir(lado,worker,falha);
    for (const {id,def} of pistas.filter(p=>!falha || p.id==="cima4")) {
      const dados = await page.evaluate(async def=>{
        const teste = window.testeDoEditor;
        const {aoTestar,recomecar,sairDoTeste} = window.f98;
        const $ = id=>document.getElementById(id);
        const linhas = [];
        window.f98Preparos=0;
        window.envios=[];
        $("editor").hidden=true;
        const inicio=performance.now();
        const erro = aoTestar(def,()=>{});
        if (erro) throw Error(erro);
        for(let i=0;i<teste.checkpoints.length;i++) {
          if(i) { teste.comeco=i; await recomecar(); }
          while (!teste.sim || $("teste-largar").disabled) {
            if(teste.erro || performance.now()-inicio>80000) throw Error($("teste-situacao").textContent);
            await new Promise(ok=>setTimeout(ok,4));
          }
          const {sim,motor,cam}=teste;
          const poses=sim.bolinhas.map(b=>[b.id,b.x,b.y,b.ax,b.ay]);
          if (motor && !motor.lugares.every(([x,y],j)=>Object.is(x,poses[j][1]) && Object.is(y,poses[j][2]))) throw Error("Posições diferentes da mensagem");
          linhas.push({poses,cam:{...cam},quantas:$("teste-quantas").value, situacao:$("teste-situacao").textContent, bandeira:teste.comeco});
        }
        const dados = {linhas,motor:!!teste.motor,indisponivel:!!teste.workerIndisponivel,preparos:window.f98Preparos,ms:performance.now()-inicio,envios:window.envios};
        sairDoTeste();
        return dados;
      },def);
      assert.equal(dados.motor,worker&&!falha);
      assert.equal(dados.indisponivel,!!falha);
      assert.equal(dados.linhas.length,def.checkpoints.length);
      assert.equal(dados.preparos===0,dados.motor);
      if(falha) assert.equal(dados.envios[0].preparo,0);
      if(falha==="prazo") assert(dados.ms>=19990);
      if(lado==="base") referencia.set(id,dados.linhas);
      else assert.deepStrictEqual(dados.linhas,referencia.get(id));
      assert.deepEqual(erros,[]);
      log({tipo:"bandeiras",id,lado,worker,falha,...dados});
    }
    await page.close();
  }
}

try {
  const inicial = await browser.newPage();
  log({tipo:"ambiente",perfil,etapa,chromium:browser.version(),...await conferirRenderer(browser,rtx)});
  await inicial.close();
  if(etapa==="sonda") await sonda();
  else await ganho();
} finally {
  await browser.close();
  await new Promise(ok=>servidor.close(ok));
}

// A leitura do sysfs é em kHz. O navegador inteiro está restrito às CPUs 4 a 11.
function amostra() {
  return {t:Date.now(),load1:Number(readFileSync("/proc/loadavg","utf8").split(" ")[0]),
    mhz:Array.from({length:8},(_,i)=>Number(readFileSync("/sys/devices/system/cpu/cpu"+(4+i)+"/cpufreq/scaling_cur_freq","utf8"))/1000)};
}
async function medir(lado, id, caso) {
  const {page,cd,erros}=await abrir(lado,true);
  try {
    const def=pistas.find(p=>p.id===id).def;
    const dados=await page.evaluate(async ({def,caso})=>{
      const $=id=>document.getElementById(id);
      await document.fonts.ready;
      $("teste-quantas").value=1000;
      const abriu=performance.now();
      window.f98Abrir(def);
      if ($("ed-construcao").hidden) throw Error("O editor não abriu");
      if (caso==="bandeira") window.f98Marcar(def.checkpoints[0]);
      else await new Promise(ok=>setTimeout(ok,2000));
      return await new Promise((ok,falhar)=>{
        const teste=window.testeDoEditor;
        const largar=$("teste-largar");
        const timeout=setTimeout(()=>falhar(Error("Sem largada "+$("teste-situacao").textContent+" "+$("ed-recado")?.textContent)),30000);
        let liberou;
        const observar=new MutationObserver(()=>{
          if (largar.disabled || !teste.sim) return;
          observar.disconnect();
          liberou=performance.now();
          largar.click();
        });
        observar.observe(largar,{attributes:true,attributeFilter:["disabled"]});
        window.f98Quadro=sim=>{
          if (!sim.largou) return;
          const fim=performance.now();
          clearTimeout(timeout);
          window.f98Quadro=null;
          teste.pausado=true;
          ok({largada:fim-inicio,liberado:liberou-inicio,desdeAbrir:fim-abriu,bolinhas:sim.bolinhas.length,
            origem:performance.timeOrigin,preparoMs:window.f98Tempo,worker:!!teste.motor,preparos:window.f98Preparos,envios:window.envios.slice(0,4),inicio,fim});
        };
        const inicio=performance.now();
        $("ed-testar").click();
      });
    },{def,caso});
    assert.deepEqual(erros,[]);
    assert(dados.worker);
    assert.equal(dados.bolinhas,caso==="bandeira"?30:1000);
    if(lado==="candidata") assert.equal(dados.preparos,0);
    const bruto=await cd.send("Runtime.getHeapUsage");
    await cd.send("HeapProfiler.collectGarbage");
    const heap=await cd.send("Runtime.getHeapUsage");
    return {...dados,bruto,heap,mib:(heap.usedSize+heap.backingStorageSize)/1048576};
  } finally { await page.close(); }
}
async function ganho() {
  const {execFileSync}=await import("node:child_process");
  const esperar=()=>execFileSync("/usr/bin/bash",["-c",`until awk 'NR==1{exit !($1<10)}' /proc/loadavg; do sleep 5 & wait $!; done`]);
  const total=Number(process.argv[5]??9);
  for(const caso of ["bandeira","inicio"]) for(const id of ["cima4","tudo-caro"]) {
    for(let par=0;par<total;par++) for (const lado of par%2?["aa","b","a"]:["a","b","aa"]) {
      for(;;) {
        esperar();
        const serie=[amostra()];
        if(serie[0].load1>=10) continue;
        const timer=setInterval(()=>serie.push(amostra()),100);
        let dados;
        try { dados=await medir(lado==="b"?"candidata":"base",id,caso); }
        finally { clearInterval(timer); }
        serie.push(amostra());
        const maximo=Math.max(...serie.map(s=>s.load1));
        const ativas=serie.filter(s=>s.t>=dados.origem+dados.inicio && s.t<=dados.origem+dados.fim);
        assert(ativas.length);
        const mhz=ativas.flatMap(s=>s.mhz).reduce((a,b)=>a+b,0)/(8*ativas.length);
        const aceita=maximo<10;
        log({tipo:"tomada",perfil,id,caso,par,lado,aceita,maximo,mhz,...dados,serie});
        if(aceita) break;
      }
    }
  }
}
