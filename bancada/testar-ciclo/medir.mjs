// Medição em janela e prova em headless do fluxo real Testar → Voltar.
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { loadavg } from "node:os";
import { extname, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const { values: op, positionals: repos } = parseArgs({ allowPositionals: true, options: {
  pixels: { type: "boolean" }, ciclos: { type: "string", default: "30" },
  "so-carga": { type: "boolean" }, "so-diagnostico": { type: "boolean" },
  "pixels-gpu": { type: "boolean" }, "pixels-sem-lcd": { type: "boolean" },
  "pixels-canvas": { type: "boolean" }, "so-ciclos": { type: "boolean" },
  pistas: { type: "string", default: "maratona,longa" },
  repetir: { type: "string", default: "1" }, dpr: { type: "string", default: "1" },
  png: { type: "string" },
} });
assert.ok(repos.length && (!op.pixels || repos.length === 2), "Informe as árvores locais a comparar.");
const raizes = repos.map(dir => resolve(dir));
const pistas = op.pistas.split(",");
assert.ok(pistas.every(pista => ["maratona", "longa"].includes(pista)));
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || "playwright");
const longa = JSON.parse(await readFile(new URL("../pistas-estresse/longa.json", import.meta.url), "utf8"));
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const servidor = createServer(async (req, res) => {
  const [, lado, ...caminho] = new URL(req.url, "http://localhost").pathname.split("/");
  const raiz = raizes[Number(lado)];
  if (!raiz) return res.writeHead(404).end();
  const arquivo = resolve(raiz, caminho.join(sep));
  if (!arquivo.startsWith(raiz + sep)) return res.writeHead(404).end();
  try {
    let dados = await readFile(arquivo);
    if (arquivo.endsWith("/editor.js")) {
      // A pista oficial excede o campo público. Só a bancada aumenta o campo,
      // para passar pelo botão real com a Maratona inteira.
      dados = dados.toString().replace("TAMANHO_DO_CAMPO,", "TAMANHO_DO_CAMPO as TAMANHO_DO_CAMPO_REAL,");
      dados = 'const TAMANHO_DO_CAMPO = location.search.includes("maratona") ? 64000 : TAMANHO_DO_CAMPO_REAL;\n' + dados
        + "\nwindow.abrirPistaDaBancada = abrirDefinicao;\n";
    }
    if (op.pixels && arquivo.endsWith("/externo.js")) {
      dados = dados.toString().replace("function quadro(agora) {", "function quadro(agora) { sonda.agoraDoQuadro = agora;");
    }
    res.writeHead(200, { "Content-Type": mime[extname(arquivo)] || "application/octet-stream" }).end(dados);
  } catch { res.writeHead(404).end(); }
});
servidor.listen(0, "127.0.0.1");
await once(servidor, "listening");
const origem = "http://127.0.0.1:" + servidor.address().port;
const emitir = dados => console.log(JSON.stringify(dados));

function observarPagina() {
  Math.random = () => 0.417;
  const nativo = {
    raf: requestAnimationFrame.bind(window), cancelar: cancelAnimationFrame.bind(window),
    timer: setTimeout.bind(window), limpar: clearTimeout.bind(window),
  };
  const pendentes = new Map(), nomes = new WeakMap(), timers = new Map();
  const canvases = [], anotados = new WeakSet(), memorias = [];
  const dados = { preparos: 0, quadros: 0, maxNoMesmoQuadro: 0, tempo: 0, instante: 0,
    ultimoQuadro: -1, noMesmoQuadro: 0, inicializacoes: 0, ultimoDesenho: null };
  window.requestAnimationFrame = fn => {
    let nome = nomes.get(fn);
    if (!nome) {
      nome = fn.name === "quadro" && new Error().stack.includes("/externo.js:") ? "teste" : "outro";
      nomes.set(fn, nome);
    }
    const id = nativo.raf(t => {
      pendentes.delete(id);
      if (nome === "outro") return fn(t);
      const inicio = performance.now();
      fn(t);
      const teste = window.testeDoEditor;
      if (teste.desenho && dados.ultimoDesenho?.deref() !== teste.desenho) {
        dados.ultimoDesenho = new WeakRef(teste.desenho);
        dados.tempo = performance.now() - inicio;
        dados.instante = performance.now();
      }
      dados.quadros++;
      dados.noMesmoQuadro = dados.ultimoQuadro === t ? dados.noMesmoQuadro + 1 : 1;
      dados.ultimoQuadro = t;
      dados.maxNoMesmoQuadro = Math.max(dados.maxNoMesmoQuadro, dados.noMesmoQuadro);
    });
    pendentes.set(id, nome);
    return id;
  };
  window.cancelAnimationFrame = id => { pendentes.delete(id); nativo.cancelar(id); };
  window.setTimeout = (fn, ms, ...args) => {
    if (typeof fn !== "function") return nativo.timer(fn, ms, ...args);
    const id = nativo.timer((...a) => { timers.delete(id); fn(...a); }, ms, ...args);
    timers.set(id, { ms, aviso3d: fn.name === "esconderAviso3d" });
    return id;
  };
  window.clearTimeout = id => { timers.delete(id); nativo.limpar(id); };
  for (const tipo of [HTMLCanvasElement, OffscreenCanvas]) {
    const get = tipo.prototype.getContext;
    tipo.prototype.getContext = function (...args) {
      if (!anotados.has(this)) { canvases.push(new WeakRef(this)); anotados.add(this); }
      return get.apply(this, args);
    };
  }
  const instanciar = WebAssembly.instantiate;
  WebAssembly.instantiate = async (...args) => {
    dados.inicializacoes++;
    const resultado = await instanciar(...args);
    const { memory } = (resultado.instance || resultado).exports;
    if (memory) memorias.push(new WeakRef(memory));
    return resultado;
  };
  dados.estado = () => {
    const teste = window.testeDoEditor, d = teste.desenho;
    const vivos = canvases.map(ref => ref.deref()).filter(Boolean);
    const area = lista => lista.reduce((s, c) => s + c.width * c.height, 0);
    const sombras = [d?.sombraDaPlataforma?.canvas, d?.sombrasDoPiso?.canvas].filter(Boolean);
    return {
      testeRAF: [...pendentes.values()].filter(n => n === "teste").length,
      rafTotal: pendentes.size, quadros: dados.quadros, maxNoMesmoQuadro: dados.maxNoMesmoQuadro,
      timersTotal: timers.size, avisos30s: [...timers.values()].filter(t => t.aviso3d).length,
      timers: [...timers.values()].map(t => t.ms),
      wasm: memorias.reduce((s, ref) => s + (ref.deref()?.buffer.byteLength || 0), 0),
      inicializacoes: dados.inicializacoes, preparos: dados.preparos,
      canvases: vivos.length, canvasesComArea: vivos.filter(c => c.width && c.height).length,
      pixelsCanvas: area(vivos), pixelsSombras: area(sombras),
      desenho: !!d, erro: !!teste.erro, sim: !!teste.sim,
    };
  };
  window.sonda = dados;
}

const ini = page => page.evaluate(() => {
  const t = window.testeDoEditor;
  let sim = t.sim;
  Object.defineProperty(t, "sim", { get: () => sim, set: s => { sim = s; if (s) sonda.preparos++; } });
});
const acao = (page, seletor) => page.evaluate(s => document.querySelector(s).click(), seletor);
const proximo = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
const estado = page => page.evaluate(() => sonda.estado());
const medida = async (page, cdp, browserCDP) => {
  await cdp.send("HeapProfiler.collectGarbage");
  const heap = await cdp.send("Runtime.getHeapUsage");
  const { processInfo } = await browserCDP.send("SystemInfo.getProcessInfo");
  const processos = await Promise.all(processInfo.map(async ({ id, type }) => {
    const status = await readFile(`/proc/${id}/smaps_rollup`, "utf8").catch(() => "");
    const rss = Number(status.match(/^Rss:\s+(\d+)/m)?.[1] || 0) * 1024;
    const pss = Number(status.match(/^Pss:\s+(\d+)/m)?.[1] || 0) * 1024;
    return { id, type, rss, pss };
  }));
  const totais = Object.fromEntries(["rss", "pss"].map(key => [key, processos.reduce((s, p) => s + p[key], 0)]));
  return { ...await estado(page), js: heap.usedSize, backingJS: heap.backingStorageSize, ...totais, processos };
};
async function navegador() {
  const args = ["--enable-gpu", "--use-gl=angle", "--use-angle=vulkan", "--enable-features=Vulkan,VulkanFromANGLE",
    "--disable-vulkan-surface", "--ozone-platform=x11", "--disable-background-timer-throttling"];
  if (op.pixels && !op["pixels-gpu"]) args.push("--disable-accelerated-2d-canvas");
  if (op.pixels && op["pixels-sem-lcd"]) args.push("--disable-lcd-text");
  return chromium.launch({
    executablePath: fileURLToPath(new URL("./chromium.sh", import.meta.url)),
    headless: !!op.pixels,
    args,
  });
}
async function abrir(browser, lado, pista, instrumentarRede) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: Number(op.dpr) });
  await page.addInitScript(observarPagina);
  page.setDefaultTimeout(30000);
  await page.route("**/*", rota => {
    if (new URL(rota.request().url()).origin !== origem) return rota.abort();
    return instrumentarRede?.(rota) || rota.continue();
  });
  if (op.pixels) {
    const instante = new Date("2026-12-05T03:00:00Z");
    await page.clock.install({ time: new Date(+instante - 1000) });
    await page.clock.pauseAt(instante);
  }
  await page.goto(`${origem}/${lado}/index.html?${pista}`);
  await page.evaluate(async dados => {
    const { PISTAS_OFICIAIS } = await import("./blocos.js");
    window.abrirPistaDaBancada(dados || PISTAS_OFICIAIS.cima4);
    const ed = window.editorDeCima;
    if (ed.analise.erros.some(e => !e.semFinal)) throw new Error(JSON.stringify(ed.analise.erros.slice(0, 5)));
  }, pista === "longa" ? longa : null);
  await ini(page);
  return page;
}
async function medir(lado, pista, repeticao) {
  const browser = await navegador();
  try {
    const page = await abrir(browser, lado, pista);
    const cdp = await page.context().newCDPSession(page), browserCDP = await browser.newBrowserCDPSession();
    const { gpu } = await browserCDP.send("SystemInfo.getInfo");
    assert.equal(gpu.featureStatus["2d_canvas"], "enabled");
    assert.match(gpu.auxAttributes.glRenderer, /Vulkan/);
    assert.doesNotMatch(gpu.auxAttributes.glRenderer, /SwiftShader/);
    const { processInfo } = await browserCDP.send("SystemInfo.getProcessInfo");
    const aferir = async ({ id }) => {
      const status = await readFile(`/proc/${id}/status`, "utf8");
      assert.match(status, /^Cpus_allowed_list:\s+28-31$/m);
      const grupo = (await readFile(`/proc/${id}/cgroup`, "utf8")).trim().split("::").at(-1);
      assert.equal((await readFile("/sys/fs/cgroup" + grupo + "/memory.max", "utf8")).trim(), "4294967296");
      return grupo;
    };
    const grupos = await Promise.all(processInfo.filter(p => ["browser", "gpu"].includes(p.type.toLowerCase())).map(aferir));
    assert.ok(grupos.length >= 2 && new Set(grupos).size === 1, JSON.stringify(processInfo));
    const registrar = dados => emitir({ lado, pista, repeticao, ...dados });
    registrar({ etapa: "ambiente", chromium: browser.version(), gpu: gpu.auxAttributes.glRenderer, grupo: grupos[0], carga: loadavg() });
    registrar({ etapa: "inicial", ...await medida(page, cdp, browserCDP) });
    const n = Number(op.ciclos);
    for (let i = 1; i <= n; i++) {
      const tempo = await page.evaluate(() => {
        const inicio = performance.now();
        document.querySelector("#ed-testar").click();
        document.querySelector('[data-modo="3d"]').click();
        return inicio;
      });
      await page.waitForFunction(() => !!(sonda.instante && testeDoEditor.desenho && testeDoEditor.sim));
      const tempos = await page.evaluate(inicio => ({ ateQuadro: sonda.instante - inicio, custoQuadro: sonda.tempo }), tempo);
      await proximo(page);
      await proximo(page);
      if ([1, 10, 20, n].includes(i)) registrar({ etapa: "dentro", ciclo: i, ...await medida(page, cdp, browserCDP) });
      const { imediato, custoSaida } = await page.evaluate(() => {
        const inicio = performance.now();
        document.querySelector("#teste-voltar").click();
        return { custoSaida: performance.now() - inicio, imediato: sonda.estado() };
      });
      await proximo(page);
      await proximo(page);
      assert.equal(imediato.erro, false, `Erro no ciclo ${i} de ${pista} (lado ${lado}).`);
      registrar({ etapa: "ciclo", ciclo: i, ...tempos, imediato, custoSaida, ...await estado(page) });
      if ([1, 10, 20, n].includes(i)) registrar({ etapa: "fora", ciclo: i, ...await medida(page, cdp, browserCDP) });
    }
    await acao(page, "#ed-testar");
    await page.waitForFunction(() => !!testeDoEditor.desenho);
    const rapido = await page.evaluate(() => {
      const sair = document.querySelector("#teste-voltar"), entrar = document.querySelector("#ed-testar");
      sonda.maxNoMesmoQuadro = 0;
      sair.click();
      const fora = sonda.estado();
      entrar.click();
      return { fora, entrou: sonda.estado() };
    });
    await proximo(page);
    await proximo(page);
    await proximo(page);
    registrar({ etapa: "reentrada-rapida", ...rapido, depois: await estado(page) });
  } finally { await browser.close(); }
}
async function cargaFria(lado, reentrar, falhar = false) {
  const browser = await navegador();
  let liberar;
  const segura = new Promise(resolve => { liberar = resolve; });
  let viuPedido;
  const pedido = new Promise(resolve => { viuPedido = resolve; });
  const erros = [];
  let pedidos = 0;
  try {
    const page = await abrir(browser, lado, "maratona", rota => {
      if (!rota.request().url().includes("rapier2d-compat")) return;
      pedidos++;
      viuPedido();
      return segura.then(() => falhar ? rota.fulfill({ status: 503, body: "Falha induzida" }) : rota.continue());
    });
    page.on("pageerror", e => erros.push(e.message));
    await acao(page, "#ed-testar");
    await pedido;
    const aviso = await page.locator("#teste-situacao").innerText();
    await acao(page, "#teste-voltar");
    if (reentrar) await acao(page, "#ed-testar");
    const resposta = page.waitForResponse(r => r.url().includes("rapier2d-compat"));
    liberar();
    await resposta;
    // Aguarda o fetch, a resolução do módulo e eventuais continuações de init.
    await page.evaluate(async () => { try { await import("./rapier2d-compat-0.14.0.es.js"); } catch {} });
    if (reentrar) await page.waitForFunction(() => !!testeDoEditor.sim);
    await page.waitForTimeout(200);
    const depois = await estado(page);
    const diagnostico = await page.evaluate(() => {
      const e = document.querySelector("#teste-situacao");
      return { texto: e.innerText, hidden: e.hidden, classe: e.className };
    });
    if (!reentrar && !falhar) {
      await acao(page, "#ed-testar");
      await page.waitForFunction(() => !!testeDoEditor.sim);
    }
    emitir({ lado, etapa: "carga-fria", reentrar, falhar, pedidos, aviso, depois, diagnostico, erros, final: await estado(page) });
  } finally { liberar(); await browser.close(); }
}

async function sairDuranteInstanciacao(lado) {
  const browser = await navegador();
  try {
    const page = await abrir(browser, lado, "maratona");
    await page.evaluate(() => {
      const instanciar = WebAssembly.instantiate;
      const portao = new Promise(resolve => { window.soltarInstanciacao = resolve; });
      WebAssembly.instantiate = async (...args) => {
        const pronta = instanciar(...args);
        await portao;
        return pronta;
      };
    });
    await acao(page, "#ed-testar");
    await page.waitForFunction(() => sonda.inicializacoes === 1);
    await acao(page, "#teste-voltar");
    await page.evaluate(() => window.soltarInstanciacao());
    await page.waitForFunction(() => sonda.estado().wasm > 0);
    await proximo(page);
    const depois = await estado(page);
    await acao(page, "#ed-testar");
    await page.waitForFunction(() => !!testeDoEditor.sim);
    emitir({ lado, etapa: "sair-durante-instanciacao", depois, final: await estado(page) });
    assert.equal(depois.preparos, 0);
  } finally { await browser.close(); }
}

async function fotos(browser, lado, pista) {
  let page;
  let liberar;
  const segura = new Promise(resolve => { liberar = resolve; });
  let viuPedido;
  const pedido = new Promise(resolve => { viuPedido = resolve; });
  try {
    page = await abrir(browser, lado, pista, rota => {
      if (!rota.request().url().includes("rapier2d-compat")) return;
      viuPedido();
      return segura.then(() => rota.continue());
    });
    const hash = {}, hashCanvas = {}, estados = {};
    const tirar = async nome => {
      const png = await page.screenshot();
      hash[nome] = createHash("sha256").update(png).digest("hex");
      estados[nome] = await page.evaluate(() => ({
        passos: testeDoEditor.sim?.passos ?? null,
        agora: sonda.agoraDoQuadro ?? null,
        erro: !!testeDoEditor.erro,
        canvas: !!testeDoEditor.desenho,
        ladrilhos: testeDoEditor.desenho?.ladrilhos.size ?? 0,
        aviso: !document.querySelector("#teste-externo").hidden && !document.querySelector("#teste-aviso-3d").hidden,
      }));
      if (op.png) await writeFile(resolve(op.png, `${lado}-${pista}-${nome}.png`), png);
      if (op["pixels-canvas"] && nome !== "editor") {
        const dados = await page.evaluate(() => document.querySelector("#teste-tela").toDataURL());
        hashCanvas[nome] = createHash("sha256").update(dados).digest("hex");
      }
      if (nome.includes("3d") || nome.includes("vencido")) {
        assert.equal(estados[nome].canvas && !estados[nome].erro, true, nome);
        assert.equal(estados[nome].passos, 0, nome);
      }
    };
    await page.clock.runFor(64);
    await acao(page, "#ed-testar");
    await pedido;
    await acao(page, '[data-modo="3d"]');
    await page.evaluate(() => { testeDoEditor.pausado = true; });
    await page.clock.runFor(48);
    await tirar("carregando");
    liberar();
    await page.waitForFunction(() => !!testeDoEditor.sim, null, { polling: 30 });
    await page.clock.runFor(16);
    await tirar("primeiro-3d");
    await page.clock.runFor(96);
    await tirar("3d");
    await acao(page, "#teste-voltar");
    await page.clock.runFor(32);
    await tirar("editor");
    await acao(page, "#ed-testar");
    await page.clock.runFor(16);
    await tirar("reentrada-primeiro-3d");
    await page.clock.runFor(96);
    await tirar("reentrada-3d");
    await acao(page, "#teste-voltar");
    await page.clock.fastForward(30000);
    await acao(page, "#ed-testar");
    await page.clock.runFor(112);
    await tirar("reentrada-aviso-vencido");
    return { hash, estados, ...(op["pixels-canvas"] ? { hashCanvas } : {}) };
  } finally { liberar(); await page?.close(); }
}

async function diagnosticar(lado, caso) {
  const browser = await navegador();
  try {
    const page = await abrir(browser, lado, "longa", async rota => {
      const url = rota.request().url();
      if (caso === "rede" && url.includes("rapier2d-compat")) return rota.fulfill({ status: 503, body: "Falha induzida" });
      if (caso === "montagem" && url.endsWith("/externo.js")) {
        const resposta = await rota.fetch();
        const fonte = (await resposta.text()).replaceAll("criarSimulacao(RAPIER,", "falhar(RAPIER,")
          + '\nfunction falhar() { throw new Error("Falha de montagem induzida"); }';
        return rota.fulfill({ response: resposta, body: fonte });
      }
      return rota.continue();
    });
    const erros = [];
    page.on("pageerror", e => erros.push(e.message));
    if (caso === "inicializacao" || caso === "sem-wasm" || caso === "3d") await page.evaluate(caso => {
      if (caso === "sem-wasm") { delete globalThis.WebAssembly; return; }
      if (caso === "inicializacao") {
        const antes = WebAssembly.instantiate;
        let primeira = true;
        WebAssembly.instantiate = (...args) => {
          if (primeira) { primeira = false; throw new Error("Falha inicial induzida"); }
          return antes(...args);
        };
      } else {
        const antes = CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage = function (...args) {
          if (this.canvas.id === "teste-tela" && testeDoEditor.modo === "3d") throw new Error("Falha de desenho induzida");
          return antes.apply(this, args);
        };
      }
    }, caso);
    await acao(page, "#ed-testar");
    if (caso === "3d") {
      await page.waitForFunction(() => !!testeDoEditor.sim);
      await acao(page, '[data-modo="3d"]');
      await proximo(page);
      await proximo(page);
    }
    if (caso !== "sem-wasm" && caso !== "3d") await page.waitForFunction(() => !!testeDoEditor.erro);
    else await proximo(page);
    const ler = () => page.evaluate(() => {
      const e = document.querySelector("#teste-situacao");
      return {
        situacao: e.hidden ? "" : e.innerText.replace(location.origin + location.pathname.replace("index.html", ""), ""),
        modo: testeDoEditor.modo, erro: !!testeDoEditor.erro,
        aviso: document.querySelector("#teste-aviso-3d").hidden ? "" : document.querySelector("#teste-aviso-3d").innerText,
        editor: !document.querySelector("#editor").hidden,
        recado: document.querySelector("#ed-recados").lastElementChild?.textContent || "",
      };
    });
    const antes = await ler();
    if (caso === "inicializacao") {
      await page.locator("#teste-situacao").getByRole("button", { name: "Recomeçar" }).click();
      await page.waitForFunction(() => !!testeDoEditor.sim, null, { polling: 30 });
    }
    const depois = await ler();
    if (!depois.editor) {
      const voltar = page.locator("#teste-situacao").getByRole("button", { name: "Voltar ao editor" });
      if (await voltar.isVisible()) await voltar.click();
      else await acao(page, "#teste-voltar");
    }
    return { antes, depois, voltou: (await ler()).editor, erros };
  } finally { await browser.close(); }
}

try {
  if (op.pixels) {
    const browser = await navegador();
    let iguais = true;
    try {
      for (const pista of pistas) {
        const antes = await fotos(browser, 0, pista), depois = await fotos(browser, 1, pista);
        const coincidencias = Object.keys(antes.hash).filter(k => antes.hash[k] === depois.hash[k]);
        emitir({ pista, dpr: Number(op.dpr), antes, depois, iguais: coincidencias });
        iguais &&= coincidencias.length === Object.keys(antes.hash).length;
      }
      assert.ok(iguais, "Há capturas diferentes.");
    } finally { await browser.close(); }
  } else if (op["so-diagnostico"]) {
    assert.equal(raizes.length, 2);
    for (const caso of ["sem-wasm", "rede", "montagem", "inicializacao", "3d"]) {
      const antes = await diagnosticar(0, caso), depois = await diagnosticar(1, caso);
      emitir({ caso, antes, depois });
      assert.equal(depois.voltou, true);
      assert.deepEqual(depois, antes);
    }
  } else {
    if (!op["so-carga"]) {
      for (let i = 1; i <= Number(op.repetir); i++) {
        const lados = [...raizes.keys()];
        if (i % 2 === 0) lados.reverse();
        for (const pista of pistas) for (const lado of lados) await medir(lado, pista, i);
      }
    }
    if (!op["so-ciclos"]) {
      for (const lado of raizes.keys()) {
        await cargaFria(lado, false);
        await cargaFria(lado, true);
        await cargaFria(lado, false, true);
        await sairDuranteInstanciacao(lado);
      }
    }
  }
} finally { servidor.close(); }
