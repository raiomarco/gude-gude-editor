import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";
import { conferirRenderer } from "./renderer.mjs";
import { definicaoDaPista } from "./bancada/pista.mjs";
import * as B from "./base/blocos.js";

const [tipo, perfil, base, candidata, paresTexto = 9] = process.argv.slice(2);
assert(["snapshot", "preparo"].includes(tipo));
assert(["a", "b"].includes(perfil));
const pares = +paresTexto;
const dirs = { a:resolve(base), b:resolve(candidata) };
const tipos = {js:"text/javascript", html:"text/html", svg:"image/svg+xml", woff2:"font/woff2", css:"text/css"};
const server = createServer((req, res) => {
  try {
    const [,lado,...partes] = new URL(req.url, "http://localhost").pathname.split("/");
    const nome = partes.join("/");
    assert(dirs[lado] && !partes.includes(".."));
    let dados = readFileSync(join(dirs[lado],nome));
    if (nome === "externo.js") {
      dados = dados.toString();
      const marco = /^ +\$\("teste-tempo"\)\.textContent = .+;$/m;
      assert.match(dados,marco);
      dados = dados.replace(marco,"$&\n  window.f93Quadro?.(sim);");
      dados += "\nwindow.f93AoTestar = aoTestar;";
    }
    if (tipo === "preparo" && nome === "blocos.js") {
      // A Maratona oficial tem 51.950 px de altura. O limite maior é só da fita.
      dados = dados.toString().replace("export const TAMANHO_DO_CAMPO = 32000;", "export const TAMANHO_DO_CAMPO = 64000;");
    }
    if (nome === "editor.js") dados = dados.toString() + "\nwindow.f93AbrirDefinicao = abrirDefinicao;";
    res.setHeader("content-type",tipos[nome.split(".").at(-1)] ?? "application/octet-stream").end(dados);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(ok => server.listen(0,"127.0.0.1",ok));
const url = "http://127.0.0.1:" + server.address().port;
const rtx = perfil === "a";
const flags = rtx ? ["--enable-gpu","--use-gl=angle","--use-angle=vulkan","--enable-features=Vulkan,VulkanFromANGLE","--disable-vulkan-surface"] :
  ["--enable-gpu","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-gpu-rasterization","--disable-accelerated-2d-canvas"];
const browser = await chromium.launch({headless:false, executablePath:new URL("./chromium.sh",import.meta.url).pathname,
  args:["--ozone-platform=x11","--window-size=1366,800","--no-proxy-server",...flags]});
const log = o => console.log(JSON.stringify(o));
const mediana = a => {const b = a.toSorted((x,y)=>x-y); return (b[(b.length-1)>>1] + b[b.length>>1])/2;};
const p90 = a => a.toSorted((x,y)=>x-y)[Math.ceil(a.length*.9)-1];
async function tomar(lado, id, worker) {
  worker = worker && lado === "b";
  const def = definicaoDaPista(B,id);
  const page = await browser.newPage({viewport:{width:1280,height:720}});
  const erros = [];
  page.on("pageerror", erro => erros.push(erro.message));
  page.on("console", msg => { if (msg.type() === "error" && msg.text().startsWith("TESTE")) erros.push(msg.text()); });
  try {
    const cd = await page.context().newCDPSession(page);
    await cd.send("Emulation.setCPUThrottlingRate",{rate:4});
    await page.goto(url+"/"+lado+"/index.html"+(worker ? "?worker=1" : ""));
    await page.waitForFunction(()=>window.f93AoTestar,null,{polling:25,timeout:30000});
    const dados = await page.evaluate(async ({def,tipo,worker}) => {
      const $ = id => document.getElementById(id);
      await document.fonts.ready;
      const ocorreu = (agir, aceitar) => new Promise((ok, falha) => {
        const inicio = performance.now(), timeout = setTimeout(()=>falha(Error("Primeiro quadro ausente: " + $("teste-situacao").textContent + " / " + $("ed-recado")?.textContent)),30000);
        window.f93Quadro = sim => {
          if (!aceitar(sim)) return;
          const fim = performance.now();
          clearTimeout(timeout);
          window.f93Quadro = null;
          ok(fim-inicio);
        };
        agir();
      });
      const esperar = ms => new Promise(ok=>setTimeout(ok,ms));
      const temMotor = () => Boolean(window.testeDoEditor.motor) === worker && window.testeDoEditor.sim?.bolinhas.length > 0;
      $("teste-quantas").value=1000;
      if (tipo === "preparo") {
        window.f93AbrirDefinicao(def);
        if ($("ed-construcao").hidden) throw Error("Editor indisponível");
        await esperar(2000);
        let liberado;
        const duracao = await ocorreu(() => {
          const largar = $("teste-largar");
          const observar = new MutationObserver(() => {
            if (largar.disabled || !temMotor()) return;
            observar.disconnect();
            liberado = performance.now();
            largar.click();
          });
          observar.observe(largar,{attributes:true,attributeFilter:["disabled"]});
          $("ed-testar").click();
        }, sim => temMotor() && sim.largou);
        return { amostras:[duracao], liberado, bolinhas:window.testeDoEditor.sim.bolinhas.length };
      }
      await ocorreu(() => {
        const erro = window.f93AoTestar(def,()=>{});
        if (erro) throw Error(erro);
      }, temMotor);
      const amostras = [];
      for (let i=0;i<4;i++) {
        const antes = window.testeDoEditor.sim;
        const ms = await ocorreu(()=>$("teste-recomecar").click(), sim=>temMotor() && sim!==antes);
        if (i) amostras.push(ms);
      }
      return { amostras, bolinhas:window.testeDoEditor.sim.bolinhas.length };
    },{def,tipo,worker});
    assert.deepEqual(erros,[]);
    const heap = await cd.send("Runtime.getHeapUsage");
    return {...dados,heap};
  } finally { await page.close(); }
}
try {
  const inicial = await browser.newPage();
  log({tipo:"ambiente",perfil,cpuTela:4,cpuWorker:"Worker do Chromium",...await conferirRenderer(browser,rtx)});
  await inicial.close();
  for (const pista of ["cima4","tudo-caro","cima1"]) {
    for (const worker of tipo==="snapshot" ? [false,true] : [true]) {
      const valores=[];
      for (let par=0;par<pares;par++) {
        const ordem = par%2 ? ["aa","b","a"] : ["a","b","aa"];
        const dados = {};
        for (const lado of ordem) dados[lado] = await tomar(lado==="b" ? "b" : "a",pista,worker);
        const [a,b,aa] = ["a","b","aa"].map(l=>mediana(dados[l].amostras));
        valores.push({base:(a+aa)/2,candidata:b,ganho:(a+aa)/2-b,aa:Math.abs(a-aa)});
        log({tipo:"par",pista,worker,par,ordem,dados,...valores.at(-1)});
      }
      log({tipo:"resumo",pista,worker,pares,
        ...Object.fromEntries(["base","candidata","ganho","aa"].map(k=>[k,mediana(valores.map(p=>p[k]))])),
        aaP90:p90(valores.map(x=>x.aa)), ganhou:valores.filter(x=>x.ganho>x.aa).length});
    }
  }
} finally {
  await browser.close();
  await new Promise(ok=>server.close(ok));
}
