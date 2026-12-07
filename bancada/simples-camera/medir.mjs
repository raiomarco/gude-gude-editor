import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, writeFileSync } from "node:fs";
import { homedir, loadavg } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { instrumentar, usarWorkerNaFita } from "./instrumentar.mjs";
import { abrir, janela, provar, relogio } from "./pagina.mjs";

const [modo, perfil, candidata, filtro] = process.argv.slice(2);
const base = "bede5e5", v27 = "0741412";
const taxa = { b: 4, c: 6, rtx: 1 }[perfil];
const gpu = perfil === "rtx";
const raiz = execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ??
  join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"));
const escopo = process.env.F71_SCOPE;
const copias = { base, aa: base, candidata, v27 };
const tamanhos = (process.env.F71_TAMANHOS ?? "1280x720").split(",").map(t => t.split("x").map(Number));
const dprs = (process.env.F71_DPRS ?? "1,2").split(",").map(Number);
const tipos = { html: "text/html", js: "text/javascript", mjs: "text/javascript",
  css: "text/css", svg: "image/svg+xml", json: "application/json", woff2: "font/woff2" };
const cache = new Map();
const ler = (ref, caminho) => execFileSync("git", ["show", ref + ":" + caminho], {
  cwd: raiz, maxBuffer: 10 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"],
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
          ler(base, "bancada/" + nome);
        if (arquivo === "queda/queda.mjs") corpo = corpo.toString() + "\nexport { lugaresEspalhados };\n";
      } else {
        corpo = ler(copias[id], arquivo);
        if (id === "candidata" && arquivo === "editor.js" && process.env.F71_CACHE_MUNDO === "1") {
          const escala = "const escala = Math.pow(2, Math.ceil(Math.log2(zoom * dpr)));";
          assert(corpo.includes(escala));
          corpo = corpo.toString().replace(escala, `const escala = Math.min(
            Math.pow(2, Math.ceil(Math.log2(zoom * dpr))),
            Math.pow(2, Math.floor(Math.log2(LADO_DA_CAMADA / Math.max(cx.x2 - cx.x1 + 120, cx.y2 - cx.y1 + 120)))));`);
        }
        if (id === "candidata" && arquivo === "externo.js" && process.env.F71_TRACO) {
          const manter = process.env.F71_TRACO === "piso" ? "paredes" : "piso";
          const original = ", tracos?." + manter;
          assert(corpo.includes(original));
          corpo = corpo.toString().replace(original, "");
        }
        if (id === "candidata" && arquivo === "externo.js" && process.env.F71_MARGEM) {
          const original = "24 + 96 / z";
          assert(corpo.includes(original));
          corpo = corpo.toString().replace(original, "24 + " + Number(process.env.F71_MARGEM) + " / z");
        }
        if (id === "candidata" && arquivo === "editor.js" && process.env.F71_SEM_TRACO) {
          const traco = process.env.F71_SEM_TRACO;
          const original = traco === "postes" ? "g.fill(c.postes);" :
            "g.stroke(c." + (traco === "piso" ? "pisos" : "paredes") + ");";
          assert(corpo.includes(original));
          corpo = corpo.toString().replace(original, "void 0;");
        }
        if (["externo.js", "teste-no-worker.js", "teste-worker.js"].includes(arquivo)) {
          corpo = instrumentar(arquivo, corpo.toString(), modo === "pixel" ? "fita" : modo,
            id === "candidata" ? process.env.F71_SONDA : undefined);
          if (arquivo === "externo.js") {
            corpo = corpo.replace(/  estado.base = \{ chao:/,
              `  (globalThis.f70Bases ??= []).push([w, h, regioes.length]);\n$&`);
            if (modo === "prova" || modo === "pixel") {
              corpo = corpo.replace(/(function desenharSimples\([^\n]+\{\n)/, '$1  globalThis.f71Traco = false;\n')
                .replace(/(traco = tracoDeParedesNaFaixa\([^\n]+\);)/,
                  '$1\n      globalThis.f71Traco = traco !== caminhos.paredes;');
            }
          }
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
for (const [w, h] of tamanhos) for (const pista of ["cima4", "tudo-caro"]) {
  for (const queda of [false, true]) {
    for (const dpr of ["prova", "pixel"].includes(modo) ? dprs : [1]) {
      const nome = [pista, queda ? "queda" : "normal", dpr].join("-");
      if (!filtro || new RegExp(filtro).test(nome)) casos.push({ pista, queda, dpr, nome, w, h });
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
  const worker = !id.startsWith("v27");
  try {
    await context.route("**/*", r => new URL(r.request().url()).origin === origem ? r.continue() : r.abort());
    await context.addInitScript(relogio, modo === "prova");
    await pagina.goto(origem + "/" + id + "/index.html" + (worker ? "?worker=1" : ""));
    const config = await pagina.evaluate(abrir, { ...caso, worker, espalhar: true });
    assert.equal(workers, Number(worker));
    const cdp = await context.newCDPSession(pagina);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: modo === "prova" ? 1 : taxa });
    let completo;
    if (modo === "perfil") {
      completo = new Promise(ok => cdp.once("Tracing.tracingComplete", ok));
      await cdp.send("Tracing.start", { categories: "devtools.timeline,disabled-by-default-devtools.timeline,cc,viz,benchmark" +
        (process.env.F69_SKIA ? ",disabled-by-default-skia,disabled-by-default-blink.graphics" : ""), transferMode: "ReturnAsStream" });
    }
    const r = await pagina.evaluate(medir, { ...caso, worker, perfil: modo === "perfil", ms: Number(process.env.F69_MS ?? 6200), corteOcupado: process.env.F69_PROVA_PISO_OCUPADO === "1" });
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
      writeFileSync(join(process.env.TMPDIR, "trace-" + caso.nome + ".json"), Buffer.concat(pedacos));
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
    const ids = ["base", "aa", "candidata"];
    const opcoes = { base: "base", ids, w: caso.w, h: caso.h, dpr: caso.dpr, n: 1000,
      quadros: Number(process.env.F71_QUADROS ?? 24), flush: "pixel", modo: "simples",
      cena: caso.pista === "cima4" ? "f35" : "a8",
      vista: caso.queda ? "toda" : "toda-normal", pista: caso.pista };
    const config = await pagina.evaluate(async opcoes => (await import("/apoio/quadros.mjs")).preparar(opcoes), opcoes);
    assert.match(config.assinatura, /^[a-f0-9]{8}$/);
    assert(caso.queda ? config.cobertura.cortes >= 2 : config.cobertura.cortes === 0);
    const contarBases = () => pagina.evaluate(() =>
      [...document.querySelectorAll("iframe")].map(frame => frame.contentWindow.f70Bases ?? []));
    if (modo === "pixel") {
      const hashes = {};
      for (const id of ids) hashes[id] = await pagina.evaluate(id => f40Prova(id), id);
      const diffs = Object.fromEntries(ids.slice(1).map(id => [id, hashes.base.flatMap(
        (hash, i) => hashes[id][i] === hash ? [] : [i - config.cobertura.aquecimento])]));
      assert.deepEqual(erros, []);
      const exemplo = diffs.candidata.length && process.env.F71_AMOSTRAR === "1"
        ? await pagina.evaluate(i => f71PrimeiroDiff("candidata", i), diffs.candidata[0] + config.cobertura.aquecimento)
        : undefined;
      emitir({ tipo: "tomada", caso, config, diffs, hashes, exemplo, bases: await contarBases() });
      return Object.values(diffs).every(quadros => !quadros.length);
    }
    const cdp = await context.newCDPSession(pagina);
    const sistema = await browser.newBrowserCDPSession();
    const { processInfo } = await sistema.send("SystemInfo.getProcessInfo");
    const cpu = gpu ? "8" : "24";
    for (const { id, type } of processInfo) {
      if (type === "renderer") execFileSync("taskset", ["-pc", cpu, String(id)]);
    }
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: taxa });
    for (let par = 0; par <= Number(process.env.F71_PARES ?? 5); par++) {
      const tomadas = await pagina.evaluate(({ ids, par }) => f40Entrelaçar(ids, par), { ids, par });
      for (const medida of tomadas) assert.equal(medida.quadrosMs.length, opcoes.quadros);
      assert.deepEqual(erros, []);
      if (par) emitir({ tipo: "tomada", caso, par, config, ids, tomadas, bases: await contarBases(), carga: loadavg()[0] });
    }
  } finally {
    await context.close();
  }
}

async function prova(browser, caso) {
  const originais = [];
  // O carregamento da Maratona na RTX já variou na F65.
  let minimo = gpu && caso.pista === "cima4" ? 5 : 2;
  while (originais.length < minimo) {
    originais.push(await emPagina(browser, "v27", caso, provar));
    if (originais.at(-1).abertura !== originais[0].abertura) minimo = 5;
  }
  const controle = await emPagina(browser, "base", caso, provar);
  const alvo = await emPagina(browser, "candidata", caso, provar);
  const esperado = originais[0];
  const variantesPrimeiro = new Set(originais.map(r => r.abertura));
  const comparar = amostra => {
    assert.equal(amostra.quadros.length, esperado.quadros.length);
    assert.deepEqual(amostra.cortes, esperado.cortes);
    const diffs = [], rgba = [], estados = [];
    for (const [i, ref] of esperado.quadros.entries()) {
      const { rgba: a, ...fisicaA } = ref;
      const { rgba: b, ...fisicaB } = amostra.quadros[i];
      if (a !== b) rgba.push(i);
      if (JSON.stringify(fisicaA) !== JSON.stringify(fisicaB)) estados.push(i);
      if (rgba.at(-1) === i || estados.at(-1) === i) diffs.push({ i, ref, alvo: amostra.quadros[i] });
    }
    return { rgba, estados, primeira: amostra.abertura, aberturaIgual: variantesPrimeiro.has(amostra.abertura), diffs };
  };
  const aa = originais.slice(1).map(comparar), b = comparar(controle), cand = comparar(alvo);
  emitir({ tipo: "tomada", caso, reproducoes: originais.length, quadros: esperado.quadros.length,
    variantesPrimeiro: [...variantesPrimeiro], aa, base: b, candidata: cand, cortes: alvo.cortes,
    final: alvo.quadros.at(-1), tracos: alvo.tracos, cobertura: Object.fromEntries(["voos", "pulos", "vivos"].map(k =>
      [k, Math.max(...alvo.quadros.map(q => q[k]))])),
    hashes: Object.fromEntries([["v27", esperado], ["base", controle], ["candidata", alvo]].map(([id, r]) =>
      [id, r.quadros.map(({ rgba, assinatura, fisica }) => [rgba, assinatura, fisica])])) });
  return [...aa, b, cand].every(r => r.aberturaIgual && !r.rgba.length && !r.estados.length);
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
  emitir({ tipo: "ambiente", taxa, canvas, raster, renderer, memory, base, v27, candidata,
    cpus: process.env.F71_CPUS, cpuNode: 28, chromium: browser.version(), node: process.version, data: new Date().toISOString() });
  if (modo === "perfil") {
    for (const caso of casos) emitir({ tipo: "tomada", caso, ...await emPagina(browser, "base", caso, janela) });
  } else if (modo === "janela") {
    assert(candidata);
    for (const caso of casos) {
      for (let par = 1; par <= 5; par++) {
        const ordem = par % 2 ? ["base", "aa", "candidata"] : ["candidata", "aa", "base"];
        for (const id of ordem) {
          emitir({ tipo: "tomada", caso, par, id, ...await emPagina(browser, id, caso, janela) });
        }
      }
    }
  } else if (modo === "pixel") {
    assert(candidata);
    for (const caso of casos) if (!await fita(browser, caso)) process.exitCode = 1;
  } else if (modo === "fita") {
    assert(candidata);
    for (const caso of casos) await fita(browser, caso);
  } else if (modo === "prova") {
    assert(candidata);
    for (const caso of casos) if (!await prova(browser, caso)) process.exitCode = 1;
  } else throw Error("Modo desconhecido: " + modo);
} finally {
  await browser?.close();
  await new Promise(ok => servidor.close(ok));
}
