import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";
import { conferirRenderer } from "./renderer.mjs";
import { definicaoDaPista } from "./bancada/pista.mjs";
import * as B from "./base/blocos.js";
import { codificar } from "./base/codigo.js";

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
      const marco = /^  \$\("teste-tempo"\)\.textContent = .+;$/m;
      assert.match(dados,marco);
      dados = dados.replace(marco,"$&\n  window.f93Quadro?.(sim);");
      dados += "\nwindow.f93AoTestar = aoTestar;";
    }
    if (nome === "editor.js") {
      dados = dados.toString() + `
window.f93Editor = {
  abrir(def) { abrirDefinicao(def); },
  editar(def) { rascunho.blocos = structuredClone(def.blocos); reanalisar(); },
};
`;
    }
    if (nome === "teste-worker.js") {
      dados = dados.toString().replace("        prepararPista(pista);",
        '$&\n        postMessage({acao:"f93-preparou", nome:pista.nome});');
    }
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
const pg = await browser.newPage({viewport:{width:1280,height:720}});
try {
  await conferirRenderer(browser,rtx);
  await pg.addInitScript(() => {
    window.f93Mensagens = [];
    window.f93Ociosas = [];
    window.requestIdleCallback = f => window.f93Ociosas.push(f);
    window.Worker = class extends Worker {
      constructor(...args) {
        super(...args);
        this.addEventListener("message", ({data}) => {
          if (data.acao === "f93-preparou") window.f93Mensagens.push(data);
        });
      }
      postMessage(m,...args) {
        if (["preparar","criar","liberar"].includes(m.acao)) window.f93Mensagens.push({
          acao:m.acao, nome:m.pista?.nome, blocos:m.pista?.blocos?.length, semente:m.opcoes?.semente, rodada:m.rodada
        });
        super.postMessage(m,...args);
      }
    };
  });
  const defs = ["cima1","cima2","cima3"].map(id=>definicaoDaPista(B,id));
  await pg.goto(url + "/b/index.html?worker=1");
  await pg.waitForFunction(()=>window.f93Editor);
  await pg.evaluate(([d]) => window.f93Editor.abrir(d), defs);
  await pg.waitForFunction(()=>window.f93Ociosas.length);
  await pg.evaluate(() => window.f93Ociosas.shift()({timeRemaining:()=>50}));
  await pg.waitForFunction(()=>window.f93Mensagens.some(m=>m.acao==="f93-preparou"));
  const abrir = () => pg.evaluate(() => document.getElementById("ed-testar").click());
  const voltar = () => pg.evaluate(() => document.getElementById("teste-voltar").click());
  const esperar = (worker, blocos) => pg.waitForFunction(({worker,blocos})=>{
    const t = window.testeDoEditor;
    return Boolean(t.sim) && Boolean(t.motor) === worker && t.pista.blocos.length === blocos;
  }, {worker,blocos});
  await abrir();
  await esperar(true,defs[0].blocos.length);
  const aquecido = await pg.evaluate(()=>window.f93Mensagens.find(m=>m.acao==="criar"));
  assert.equal(aquecido.blocos,undefined);
  assert(Number.isInteger(aquecido.semente));
  const idle = await pg.evaluate(()=>window.f93Mensagens.find(m=>m.acao==="preparar"));
  assert.equal(idle.blocos,defs[0].blocos.length);
  assert.equal(idle.semente,undefined);
  await voltar();
  await pg.evaluate(d=>window.f93Editor.editar(d),defs[1]);
  await pg.waitForFunction(()=>window.f93Ociosas.length);
  // A revisão mudou de novo antes de o callback ocioso da segunda revisão rodar.
  await pg.evaluate(d=>window.f93Editor.editar(d),defs[2]);
  await abrir();
  await esperar(true,defs[2].blocos.length);
  await pg.evaluate(()=>window.f93Ociosas.splice(0).forEach(f=>f({timeRemaining:()=>50})));
  const edicao = await pg.evaluate(()=>window.f93Mensagens);
  assert.equal(edicao.filter(m=>m.acao==="preparar").length,1);
  assert.equal(edicao.filter(m=>m.acao==="criar").at(-1).blocos,defs[2].blocos.length);
  log({tipo:"revisao",aquecido,edicao});
  await pg.route("**/teste-worker.js", route=>route.abort());
  await pg.reload();
  await pg.waitForFunction(()=>window.f93Editor);
  await pg.evaluate(([d]) => window.f93Editor.abrir(d), defs);
  await pg.waitForFunction(()=>window.f93Ociosas.length);
  await pg.evaluate(() => window.f93Ociosas.shift()({timeRemaining:()=>50}));
  await pg.waitForFunction(()=>window.f93Mensagens.some(m=>m.acao==="preparar"));
  await abrir();
  await esperar(false,defs[0].blocos.length);
  await pg.evaluate(() => document.getElementById("teste-recomecar").click());
  await esperar(false,defs[0].blocos.length);
  assert.equal(await pg.evaluate(()=>window.testeDoEditor.erro),false);
  log({tipo:"fallback",mensagens:await pg.evaluate(()=>window.f93Mensagens)});
} finally {
  await browser.close();
  await new Promise(ok=>server.close(ok));
}
