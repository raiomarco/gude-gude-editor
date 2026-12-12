import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [pasta] = process.argv.slice(2);
const raiz = join(pasta, "worker-testar-a4");
const navegador = fileURLToPath(new URL("file://" + join(pasta, "bancada295/bancada/rodada-v2.9/navegador.sh")));
const { chromium } = await import(join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const servidor = createServer(async (req, res) => {
  try {
    const nome = new URL(req.url, "http://localhost").pathname.slice(1);
    assert(/^[\w./-]+$/.test(nome) && !nome.split("/").includes(".."));
    let dados = await readFile(join(raiz, nome));
    if (nome === "externo.js") dados = dados + "\nwindow.abrirParaProva = aoTestar;";
    if (nome === "teste-worker.js") {
      const inicio = 'postMessage({ acao: "iniciou", rodada: m.rodada });';
      assert(dados.includes(inicio));
      dados = dados.toString().replace(inicio, inicio +
        '\n      if (m.trava) Atomics.wait(new Int32Array(m.trava), 0, 0, 15000);');
    }
    const tipos = { js: "text/javascript", html: "text/html", svg: "image/svg+xml", woff2: "font/woff2" };
    res.writeHead(200, {
      "Content-Type": tipos[nome.split(".").at(-1)] ?? "application/octet-stream",
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    }).end(dados);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + servidor.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath: navegador, headless: false, args: [
    "--ozone-platform=x11", "--disable-gpu", "--use-angle=swiftshader",
    "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization",
  ] });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  assert.match(gpu.auxAttributes.glRenderer, /SwiftShader/i);
  assert.equal(gpu.featureStatus["2d_canvas"], "disabled_software");
  console.log(JSON.stringify({ chromium: browser.version(), renderer: gpu.auxAttributes.glRenderer }));
  const limite = execFileSync("systemctl", ["--user", "show", process.env.R5_SCOPE + ".scope", "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(limite, "4294967296");
  const clicar = (pagina, seletor) => pagina.locator(seletor).evaluate(el => el.click());
  const abrir = async (bloquear, travar = false) => {
    const pagina = await browser.newPage({ viewport: { width: 960, height: 640 } });
    pagina.on("pageerror", e => console.log("Erro de página:", e.message));
    await pagina.context().route("**/*", rota => rota.request().url().startsWith(url + "/") ? rota.continue() : rota.abort());
    await pagina.addInitScript(({ bloquear, travar }) => {
      const pedidos = [], respostas = [], agendados = new Map();
      let agora = 0, seq = 0, encerrou = 0;
      const set = window.setTimeout.bind(window), clear = window.clearTimeout.bind(window);
      window.setTimeout = (fn, ms, ...args) => {
        if (ms !== 20_000 && ms !== 60_000) return set(fn, ms, ...args);
        const id = --seq;
        agendados.set(id, { vence: agora + ms, fn });
        return id;
      };
      window.clearTimeout = id => id < 0 ? agendados.delete(id) : clear(id);
      const WorkerReal = window.Worker;
      window.Worker = class extends WorkerReal {
        constructor(...args) {
          super(...args);
          this.addEventListener("message", ({ data }) => respostas.push([data.acao, data.rodada]));
        }
        postMessage(m) {
          pedidos.push(m.acao);
          if (m.acao === bloquear) return;
          if (travar && m.acao === "criar" && !window.prova.trava) {
            window.prova.trava = new Int32Array(new SharedArrayBuffer(4));
            m.trava = window.prova.trava.buffer;
          }
          super.postMessage(m);
        }
        terminate() { encerrou++; super.terminate(); }
      };
      window.prova = {
        pedidos, respostas,
        passar(ms) {
          agora += ms;
          for (const [id, item] of agendados) {
            if (item.vence > agora) continue;
            agendados.delete(id);
            item.fn();
          }
        },
        liberar() { Atomics.store(this.trava, 0, 1); Atomics.notify(this.trava, 0); },
        estado() {
          const { sim, motor, modo, workerIndisponivel } = window.testeDoEditor;
          const aviso = document.querySelector("#teste-situacao");
          return { rodadaPronta: !!sim, motor: !!motor, indisponivel: !!workerIndisponivel,
            modo, aviso: aviso.hidden ? "" : aviso.querySelector("p").textContent, encerrou,
            prazos: [...agendados.values()].map(t => t.vence - agora) };
        },
      };
    }, { bloquear, travar });
    await pagina.goto(url + "/index.html?worker=1");
    await pagina.evaluate(async () => {
      const { PISTAS_OFICIAIS } = await import("./blocos.js");
      document.getElementById("editor").hidden = true;
      document.getElementById("teste-quantas").value = 30;
      const erro = window.abrirParaProva(structuredClone(PISTAS_OFICIAIS.cima1), () => {});
      if (erro) throw new Error(erro);
    });
    return pagina;
  };
  const estado = pagina => pagina.evaluate(() => window.prova.estado());
  const esperar = (pagina, predicado, arg) => pagina.waitForFunction(predicado, arg, { timeout: 10_000 });
  {
    const pagina = await abrir(null, true);
    await esperar(pagina, () => window.prova.respostas.some(([acao, rodada]) => acao === "iniciou" && rodada === 1));
    assert.deepEqual((await estado(pagina)).prazos, [20_000]);
    await clicar(pagina, "#teste-recomecar");
    await esperar(pagina, () => window.prova.pedidos.filter(a => a === "criar").length === 2);
    assert.deepEqual((await estado(pagina)).prazos, [60_000]);
    await pagina.evaluate(() => window.prova.passar(21_000));
    const naFila = await estado(pagina);
    assert.equal(naFila.encerrou, 0);
    assert.equal(naFila.rodadaPronta, false);
    assert(!await pagina.evaluate(() => window.prova.respostas.some(([, rodada]) => rodada === 2)));
    await pagina.evaluate(() => window.prova.liberar());
    await esperar(pagina, () => window.testeDoEditor.sim);
    const depois = await estado(pagina);
    assert(depois.motor && !depois.indisponivel && !depois.aviso && !depois.encerrou);
    assert(await pagina.evaluate(() => window.prova.respostas.some(([acao, rodada]) => acao === "pronto" && rodada === 2)));
    console.log(JSON.stringify({ caso: "Recomeçar durante montagem", esperaSimuladaMs: 21_000, naFila, depois }));
    await pagina.close();
  }
  for (const acao of ["produzir", "largar"]) {
    const pagina = await abrir(acao);
    await esperar(pagina, () => window.testeDoEditor.sim);
    if (acao === "largar") await clicar(pagina, "#teste-largar");
    await esperar(pagina, a => window.prova.pedidos.includes(a), acao);
    await pagina.evaluate(() => window.prova.passar(19_999));
    const antes = await estado(pagina);
    assert(!antes.aviso && !antes.encerrou);
    await pagina.evaluate(() => window.prova.passar(1));
    const expirou = await estado(pagina);
    assert(expirou.indisponivel && expirou.encerrou === 1);
    assert.match(expirou.aviso, /a física em segundo plano parou.*modo normal/i);
    await clicar(pagina, '[data-modo="3d"]');
    assert.equal((await estado(pagina)).modo, "3d");
    assert.equal((await estado(pagina)).aviso, expirou.aviso);
    await clicar(pagina, '[data-modo="simples"]');
    const trocou = await estado(pagina);
    assert.equal(trocou.modo, "simples");
    assert.equal(trocou.aviso, expirou.aviso);
    await clicar(pagina, "#teste-situacao button:first-child");
    await esperar(pagina, () => {
      const { sim, motor } = window.testeDoEditor;
      return sim?.passos > 0 && !motor;
    });
    const voltou = await estado(pagina);
    assert(voltou.rodadaPronta && !voltou.motor && !voltou.aviso);
    console.log(JSON.stringify({ caso: acao, antes, expirou, trocou, voltou }));
    await pagina.close();
  }
  for (const acao of ["criar", null]) {
    const pagina = await abrir(acao, !acao);
    await esperar(pagina, () => window.prova.pedidos.includes("criar"));
    if (!acao) await esperar(pagina, () => window.prova.respostas.some(([a]) => a === "iniciou"));
    const prazo = acao ? 60_000 : 20_000;
    await pagina.evaluate(ms => window.prova.passar(ms - 1), prazo);
    assert.equal((await estado(pagina)).encerrou, 0);
    await pagina.evaluate(() => window.prova.passar(1));
    await esperar(pagina, () => window.testeDoEditor.sim && !window.testeDoEditor.motor);
    const voltou = await estado(pagina);
    assert(voltou.rodadaPronta && voltou.indisponivel && voltou.encerrou === 1);
    console.log(JSON.stringify({ caso: acao ? "sem início" : "sem pronto após início", prazo, voltou }));
    await pagina.close();
  }
} finally {
  await browser?.close();
  servidor.close();
}
