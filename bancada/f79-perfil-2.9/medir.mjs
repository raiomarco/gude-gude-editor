import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { instrumentar, usarWorkerNaFita } from "./instrumentar.mjs";
import { abrir, janela, relogio } from "./pagina.mjs";

const [modo, perfil, candidataArg, filtro = process.env.F79_FILTRO] = process.argv.slice(2);
const base = process.env.F79_BASE || "505db40";
const v29 = "a174470";
const candidata = candidataArg || base;
const perfis = {
  a: { taxa: 4, gpu: true, cpu: "8" },
  b: { taxa: 4, gpu: false, cpu: "24" },
  c: { taxa: 6, gpu: false, cpu: "24" },
};
assert(perfil in perfis, `Perfil desconhecido: ${perfil}`);
const { taxa, gpu, cpu: cpuFixa } = perfis[perfil];
const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const escopo = process.env.F79_SCOPE;
const copias = { base, aa: base, candidata, v29 };
const sondas = (process.env.F79_SONDAS ?? "").split(",").filter(Boolean);
for (const sonda of sondas) copias["sonda-" + sonda] = base;
const tamanhos = (process.env.F79_TAMANHOS ?? "1280x720").split(",").map(t => t.split("x").map(Number));
const dprs = (process.env.F79_DPRS ?? "1,2").split(",").map(Number);
const workersList = (process.env.F79_WORKERS ?? (modo === "perfil" ? "1,0" : "1")).split(",").map(Number).map(Boolean);
const pistasList = (process.env.F79_PISTAS ?? "cima4,tudo-caro").split(",");
const quedasList = (process.env.F79_QUEDAS ?? "0,1").split(",").map(Number).map(Boolean);

const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", svg: "image/svg+xml", json: "application/json", woff2: "font/woff2", png: "image/png" };
const cache = new Map();
const ler = (ref, caminho) => execFileSync("git", ["show", ref + ":" + caminho], {
  cwd: raiz, maxBuffer: 16 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
});
const emitir = d => console.log(JSON.stringify({ modo, perfil, ...d }));

const servidor = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost").pathname;
  if (url === "/") return res.setHeader("Content-Type", "text/html").end("<!doctype html><body>");
  const [, id, ...partes] = url.split("/");
  const arquivo = partes.join("/");
  if (!/^[\w./-]+$/.test(arquivo) || partes.includes("..") || (id !== "apoio" && !copias[id])) {
    return res.writeHead(404).end();
  }
  try {
    if (!cache.has(url)) {
      let corpo;
      if (id === "apoio") {
        const nome = arquivo === "quadros.mjs" ? "desenho-deterministico/quadros.mjs" : arquivo;
        corpo = arquivo === "camera.mjs" ? readFileSync(new URL("./camera.mjs", import.meta.url)) :
          arquivo === "quadros.mjs" ? usarWorkerNaFita(readFileSync(join(process.env.TMPDIR, "quadros.mjs"), "utf8")) :
          ler("origin/bancada-2.9", "bancada/" + nome);
        if (arquivo === "queda/queda.mjs") {
          corpo = corpo.toString() + "\nexport { lugaresEspalhados, pistaSimples };\n";
        }
      } else {
        corpo = ler(copias[id], arquivo);
        if (["externo.js", "desenho.js", "teste-no-worker.js", "teste-worker.js", "bolinhas.js"].includes(arquivo)) {
          const sonda = id.startsWith("sonda-") ? id.slice(6) : id === "candidata" ? process.env.F79_SONDA : undefined;
          corpo = instrumentar(arquivo, corpo.toString(), modo, sonda);
        }
      }
      cache.set(url, corpo);
    }
    res.setHeader("Content-Type", tipos[arquivo.split(".").at(-1)] ?? "application/octet-stream").end(cache.get(url));
  } catch (erro) {
    if (erro.status !== 128) console.error(erro);
    res.writeHead(404).end();
  }
});
await new Promise(ok => servidor.listen(0, "127.0.0.1", ok));
const origem = "http://127.0.0.1:" + servidor.address().port;
const launcher = fileURLToPath(new URL("chromium.sh", import.meta.url));

const casos = [];
for (const [w, h] of tamanhos) {
  for (const pista of pistasList) {
    for (const queda of quedasList) {
      for (const dpr of dprs) {
        for (const worker of workersList) {
          const nome = [pista, queda ? "queda" : "normal", "dpr" + dpr, worker ? "w1" : "w0"].join("-");
          if (!filtro || new RegExp(filtro).test(nome)) casos.push({ pista, queda, dpr, worker, nome, w, h });
        }
      }
    }
  }
}
assert(casos.length, "Sem cenários selecionados");

async function emPagina(browser, id, caso, medir) {
  const context = await browser.newContext({ viewport: { width: caso.w, height: caso.h }, deviceScaleFactor: caso.dpr });
  const pagina = await context.newPage();
  const erros = [];
  let workers = 0;
  pagina.on("pageerror", erro => erros.push(erro.message));
  pagina.on("worker", () => workers++);
  const worker = caso.worker;
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await context.addInitScript(relogio, false);
    const endereco = origem + "/" + id + "/index.html" + (worker ? "?worker=1" : "");
    for (let tentativa = 0; ; tentativa++) {
      try {
        await pagina.goto(endereco);
        await pagina.waitForFunction(() => window.f69 && window.testeDoEditor, undefined, { polling: 20, timeout: 15000 });
        break;
      } catch (erro) {
        if (tentativa) throw new Error(`O módulo do Testar não inicializou em ${id} (${caso.nome}). ${erros.join(" ")}`, { cause: erro });
        emitir({ tipo: "repeticao", caso, id, motivo: "O módulo do Testar ainda não inicializou", erros: [...erros] });
        erros.length = 0;
        workers = 0;
      }
    }
    const config = await pagina.evaluate(abrir, { ...caso, worker, espalhar: process.env.F79_DENSO !== "1" });
    assert.equal(workers, Number(worker));
    const cdp = await context.newCDPSession(pagina);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: taxa });
    let completo;
    if (modo === "perfil") {
      completo = new Promise(ok => cdp.once("Tracing.tracingComplete", ok));
      const cats = [
        "devtools.timeline",
        "disabled-by-default-devtools.timeline",
        "cc",
        "viz",
        "benchmark",
        "v8",
        "disabled-by-default-v8.cpu_profiler",
      ];
      if (process.env.F79_SKIA === "1") cats.push("disabled-by-default-skia", "disabled-by-default-blink.graphics");
      await cdp.send("Tracing.start", { categories: cats.join(","), transferMode: "ReturnAsStream" });
    }
    const r = await pagina.evaluate(medir, {
      ...caso, worker, perfil: modo === "perfil",
      ms: Number(process.env.F79_MS ?? 4500),
    });
    if (completo) {
      await cdp.send("Tracing.end");
      const { stream } = await completo;
      const pedacos = [];
      while (true) {
        const p = await cdp.send("IO.read", { handle: stream });
        pedacos.push(Buffer.from(p.data, p.base64Encoded ? "base64" : "utf8"));
        if (p.eof) break;
      }
      await cdp.send("IO.close", { handle: stream });
      const traceDir = process.env.F79_TRACE_DIR || process.env.TMPDIR;
      writeFileSync(join(traceDir, `trace-${perfil}-${caso.nome}.json`), Buffer.concat(pedacos));
    }
    assert.deepEqual(erros, []);
    assert(!r.erro && !r.pausou);
    return { config, carga: loadavg()[0], ...r };
  } finally {
    await context.close();
  }
}

async function fita(browser, caso) {
  const context = await browser.newContext({ viewport: { width: caso.w, height: caso.h }, deviceScaleFactor: caso.dpr });
  const pagina = await context.newPage();
  const erros = [];
  pagina.on("pageerror", erro => erros.push(erro.message));
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await pagina.goto(origem);
    const ids = ["base", "aa", ...(sondas.length ? sondas.map(s => "sonda-" + s) : ["candidata"])];
    const refs = Object.fromEntries(ids.map(id => [id, copias[id]]));
    const quadros = sondas.length ? 20 : 18;
    const opcoes = {
      base: "base", ids, w: caso.w, h: caso.h, dpr: caso.dpr, n: 1000,
      quadros: Number(process.env.F79_QUADROS ?? quadros), flush: "pixel", modo: "3d",
      cena: caso.pista === "cima4" ? "f35" : "a8",
      vista: caso.queda ? "toda" : "toda-normal", pista: caso.pista,
    };
    const config = await pagina.evaluate(async opcoes => (await import("/apoio/quadros.mjs")).preparar(opcoes), opcoes);
    assert.match(config.assinatura, /^[a-f0-9]{8}$/);
    const cdp = await context.newCDPSession(pagina);
    const sistema = await browser.newBrowserCDPSession();
    const { processInfo } = await sistema.send("SystemInfo.getProcessInfo");
    for (const { id, type } of processInfo) {
      if (type === "renderer") execFileSync("taskset", ["-pc", cpuFixa, String(id)]);
    }
    const desacelerar = rate => cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const pares = Number(process.env.F79_PARES ?? (sondas.length ? 2 : 3));
    for (let par = sondas.length ? 1 : 0; par <= pares; par++) {
      const aquecerCurto = par === 0;
      await pagina.evaluate(ids => f40MontarGrupo(ids), ids);
      let tomadas;
      await desacelerar(taxa);
      try {
        tomadas = await pagina.evaluate(({ par, aquecerCurto }) =>
          f40RodarGrupo(par, aquecerCurto), { par, aquecerCurto });
      } finally {
        await desacelerar(1);
        await pagina.evaluate(() => f40LimparGrupo());
      }
      for (const medida of tomadas) assert.equal(medida.quadrosMs.length, aquecerCurto ? 3 : opcoes.quadros);
      assert.deepEqual(erros, []);
      if (par) emitir({ tipo: "tomada", caso, par, config, ids, refs, tomadas, carga: loadavg()[0] });
    }
  } finally {
    await context.close();
  }
}

let browser;
try {
  const args = gpu
    ? ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE", "--disable-vulkan-surface"]
    : ["--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
  args.push("--ozone-platform=x11", "--window-size=1366,800");
  browser = await chromium.launch({ executablePath: launcher, headless: false, args });
  const cdp = await browser.newBrowserCDPSession();
  const { gpu: info } = await cdp.send("SystemInfo.getInfo");
  const canvas = info.featureStatus["2d_canvas"], raster = info.featureStatus.rasterization;
  const renderer = info.auxAttributes.glRenderer;
  const esperado = gpu ? "enabled" : "disabled_software";
  assert.equal(canvas, esperado);
  assert.equal(raster, esperado);
  assert.match(renderer, gpu ? /NVIDIA/i : /SwiftShader/i);
  const memory = execFileSync("systemctl", ["--user", "show", escopo + ".scope", "-p", "MemoryMax", "--value"], { encoding: "utf8" }).trim();
  assert.equal(memory, "4294967296");
  emitir({ tipo: "ambiente", taxa, canvas, raster, renderer, memory, base, v29, candidata,
    cpus: process.env.F79_CPUS, cpuNode: 28, chromium: browser.version(), node: process.version, data: new Date().toISOString() });
  if (modo === "perfil") {
    for (const caso of casos) emitir({ tipo: "tomada", caso, ...await emPagina(browser, "base", caso, janela) });
  } else if (modo === "fita") {
    for (const caso of casos) await fita(browser, caso);
  } else if (modo === "janela") {
    const pares = Number(process.env.F79_PARES ?? 3);
    for (const caso of casos) {
      for (let par = 1; par <= pares; par++) {
        const ordem = par % 2 ? ["base", "candidata", "aa"] : ["aa", "candidata", "base"];
        for (const id of ordem) {
          emitir({ tipo: "tomada", caso, par, id, ...await emPagina(browser, id, caso, janela) });
        }
      }
    }
  } else throw Error("Modo desconhecido: " + modo);
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
