import { createServer } from "node:http";
import { readFileSync, appendFileSync, mkdirSync, existsSync } from "node:fs";
import { loadavg } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { definicaoDaPista } from "../pista.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const PLAYWRIGHT = process.env.PLAYWRIGHT_CORE || "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs";
const CHROME = process.env.CHROME || "/usr/bin/google-chrome-stable";
const { chromium } = await import(PLAYWRIGHT);
const B = await import(pathToFileURL(path.join(RAIZ, "blocos.js")).href);

const args = process.argv.slice(2);
const lote = args.includes("--lote") ? args[args.indexOf("--lote") + 1] : "smoke";
const saida = path.join(RAIZ, "bancada/k210/dados", `${lote}.jsonl`);
mkdirSync(path.dirname(saida), { recursive: true });

const TIPOS = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

function instrumentar(fonte) {
  const marcaFisica = "    const inicio = performance.now();\n    let passos = 0;";
  const marcaFimFisica = "    medirLentidao(performance.now() - inicio);";
  const marcaFimQuadro = `    $("teste-tempo").textContent = \`\${String(Math.floor(t / 60)).padStart(2, "0")}:\${String(Math.floor(t % 60)).padStart(2, "0")}\`;`;
  if (!fonte.includes(marcaFisica) || !fonte.includes(marcaFimFisica) || !fonte.includes(marcaFimQuadro)) {
    throw new Error("gancho de medição ausente em externo.js");
  }
  fonte = fonte.replace(marcaFisica, "    const inicio = performance.now();\n    const k210Fisica0 = inicio;\n    let passos = 0;");
  fonte = fonte.replace(marcaFimFisica, "    medirLentidao(performance.now() - inicio);\n    const k210Fisica1 = performance.now();");
  fonte = fonte.replace(marcaFimQuadro, `${marcaFimQuadro}\n    window.k210Amostra?.(k210Fisica1 - k210Fisica0, performance.now() - k210Fisica1, passos, sim.tempo, sim.passos, agora);`);
  return fonte + `
window.k210 = {
  aoTestar, escolherModoDoTeste, verPistaToda, sairDoTeste,
  get teste() { return teste; },
  retomar() {
    if (!teste.rodando) { teste.rodando = true; teste.quadro = requestAnimationFrame(quadro); }
  },
};
`;
}

const servidor = createServer((req, res) => {
  try {
    const nome = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname).replace(/^\/+/, "") || "index.html";
    if (nome.includes("..")) return res.writeHead(404).end();
    const arq = path.join(RAIZ, nome);
    if (!arq.startsWith(RAIZ) || !existsSync(arq)) return res.writeHead(404).end();
    let corpo = readFileSync(arq);
    if (nome === "externo.js") corpo = instrumentar(corpo.toString());
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(nome)] || "application/octet-stream", "Cache-Control": "no-store" }).end(corpo);
  } catch (erro) {
    res.writeHead(500).end(String(erro));
  }
});
await new Promise((resolve) => servidor.listen(0, "127.0.0.1", resolve));
const origem = `http://127.0.0.1:${servidor.address().port}`;

const CASOS = {
  smoke: [
    { pista: "cima1", n: 200, modo: "simples", cpu: 4, ms: 1500, aquecer: 600, papel: "A1" },
  ],
  matriz: montarMatriz(),
  aa: [
    { pista: "cima4", n: 200, modo: "simples", cpu: 4, ms: 2500, aquecer: 800, papel: "A1" },
    { pista: "cima4", n: 200, modo: "simples", cpu: 4, ms: 2500, aquecer: 800, papel: "A2" },
    { pista: "cima4", n: 1000, modo: "simples", cpu: 4, ms: 2500, aquecer: 800, papel: "A1" },
    { pista: "cima4", n: 1000, modo: "simples", cpu: 4, ms: 2500, aquecer: 800, papel: "A2" },
    { pista: "cima1", n: 200, modo: "simples", cpu: 4, ms: 2500, aquecer: 800, papel: "A1" },
    { pista: "cima1", n: 200, modo: "simples", cpu: 4, ms: 2500, aquecer: 800, papel: "A2" },
    { pista: "cima1", n: 1000, modo: "3d", cpu: 4, ms: 4000, aquecer: 1500, papel: "A1" },
    { pista: "cima1", n: 1000, modo: "3d", cpu: 4, ms: 4000, aquecer: 1500, papel: "A2" },
  ],
  isolar: montarIsolar(),
  matriz3d: montarMatriz3d(),
};

function montarMatriz() {
  const casos = [];
  const pistas = ["cima4", "tudo-caro", "cima1"];
  const ns = [200, 500, 1000];
  const modos = ["3d", "simples"];
  const cpus = [4, 6];
  let i = 0;
  for (const cpu of cpus) {
    for (const pista of pistas) {
      for (const n of ns) {
        for (const modo of modos) {
          casos.push({ pista, n, modo, cpu, ms: 2200, aquecer: 700, papel: "A", ordem: i++ });
        }
      }
    }
  }
  return casos;
}

function montarMatriz3d() {
  const casos = [];
  for (const cpu of [4, 6]) {
    for (const pista of ["cima4", "tudo-caro", "cima1"]) {
      for (const n of [200, 500, 1000]) {
        casos.push({ pista, n, modo: "3d", cpu, ms: 7000, aquecer: 0, papel: "A3d", esperarQuadros: 3 });
      }
    }
  }
  return casos;
}

function montarIsolar() {
  const casos = [];
  for (const cpu of [4, 6]) {
    for (const pista of ["cima4", "tudo-caro", "cima1"]) {
      for (const n of [200, 1000]) {
        casos.push({ pista, n, modo: "simples", cpu, ms: 2000, aquecer: 500, papel: "isolar", isolar: true });
      }
    }
  }
  return casos;
}

const casos = CASOS[lote];
if (!casos) throw new Error(`lote desconhecido: ${lote}`);

function mediana(xs) {
  if (!xs.length) return null;
  const s = xs.toSorted((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

async function gpuDesligada(page) {
  return page.evaluate(() => {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
    if (!gl) return { webgl: false, renderer: "sem-webgl" };
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
    return { webgl: true, renderer: String(renderer) };
  });
}

async function medirCaso(page, caso) {
  const def = definicaoDaPista(B, caso.pista);
  const loadAntes = loadavg()[0];
  const resultado = await page.evaluate(async ({ def, n, modo, ms, aquecer, isolar, esperarQuadros }) => {
    const garantir = (ok, msg) => { if (!ok) throw new Error(msg); };
    const quadro = () => new Promise((r) => requestAnimationFrame(r));
    const ate = async (pred, teto = 60000) => {
      const fim = performance.now() + teto;
      while (!pred()) {
        garantir(performance.now() < fim, "espera esgotada: " + (document.getElementById("teste-situacao")?.textContent || ""));
        await quadro();
      }
    };
    Math.random = () => 0.123456789;
    const quantas = document.getElementById("teste-quantas");
    quantas.value = String(n);
    quantas.dispatchEvent(new Event("input", { bubbles: true }));
    window.k210.escolherModoDoTeste(modo);
    const erro = window.k210.aoTestar(def, () => {});
    garantir(!erro, erro || "aoTestar");
    await ate(() => window.testeDoEditor.sim && window.testeDoEditor.sim.bolinhas.length === n);
    window.k210.verPistaToda();
    if (modo === "3d") await ate(() => window.testeDoEditor.desenho, 90000);
    document.getElementById("teste-largar").click();
    await ate(() => window.testeDoEditor.sim.largou);
    const amostras = [];
    window.k210Amostra = (...a) => amostras.push(a);
    const tAquece = performance.now();
    const tetoAquece = tAquece + Math.max(aquecer, esperarQuadros ? 12000 : aquecer);
    while (performance.now() < tetoAquece) {
      if (esperarQuadros && amostras.length >= esperarQuadros && performance.now() - tAquece >= aquecer) break;
      if (!esperarQuadros && performance.now() - tAquece >= aquecer) break;
      await quadro();
    }
    amostras.length = 0;
    const passos0 = window.testeDoEditor.sim.passos;
    const tempo0 = window.testeDoEditor.sim.tempo;
    const parede0 = performance.now();
    while (performance.now() - parede0 < ms) await quadro();
    const parede1 = performance.now();
    const passos1 = window.testeDoEditor.sim.passos;
    const tempo1 = window.testeDoEditor.sim.tempo;
    window.k210Amostra = null;
    const parede = (parede1 - parede0) / 1000;
    const fisica = amostras.map((a) => a[0]);
    const desenho = amostras.map((a) => a[1]);
    const passosQ = amostras.map((a) => a[2]);
    const corrida = {
      quadros: amostras.length,
      fps: amostras.length / parede,
      parede_s: parede,
      sim_s: tempo1 - tempo0,
      ritmo: parede > 0 ? (tempo1 - tempo0) / parede : 0,
      atraso: parede > 0 ? 1 - (tempo1 - tempo0) / parede : 1,
      passos: passos1 - passos0,
      passos_por_s: (passos1 - passos0) / parede,
      fisica_ms_mediana: medianaLocal(fisica),
      desenho_ms_mediana: medianaLocal(desenho),
      fisica_ms_media: media(fisica),
      desenho_ms_media: media(desenho),
      passos_por_quadro: media(passosQ),
      modo_final: window.testeDoEditor.modo,
    };
    let isolamento = null;
    if (isolar) {
      const teste = window.testeDoEditor;
      teste.rodando = false;
      teste.pausado = true;
      const sim = teste.sim;
      const { passo } = await import("./fisica.js");
      const nPassos = 90;
      const f0 = performance.now();
      for (let i = 0; i < nPassos; i++) passo(sim);
      const f1 = performance.now();
      const desenhar = async (qual) => {
        window.k210.escolherModoDoTeste(qual);
        if (qual === "3d") {
          const fim = performance.now() + 90000;
          while (!teste.desenho && performance.now() < fim) await quadro();
        }
        teste.pausado = true;
        const d0 = performance.now();
        let q = 0;
        while (performance.now() - d0 < 1200) {
          window.k210.teste;
          const agora = performance.now();
          if (qual === "3d") {
            const canvas = document.getElementById("teste-tela");
            const ctx = canvas.getContext("2d");
          }
          await new Promise((r) => requestAnimationFrame(() => {
            const ev = new Event("k210");
            r(ev);
          }));
          q++;
        }
        return { modo: qual, fps_raf: q / ((performance.now() - d0) / 1000) };
      };
      isolamento = {
        fisica_ms_por_passo: (f1 - f0) / nPassos,
        fisica_passos_por_s: nPassos / ((f1 - f0) / 1000),
      };
    }
    window.k210.sairDoTeste();
    return { corrida, isolamento };
    function media(xs) { return xs.length ? xs.reduce((s, v) => s + v, 0) / xs.length : null; }
    function medianaLocal(xs) {
      if (!xs.length) return null;
      const s = xs.toSorted((a, b) => a - b);
      const m = Math.floor(s.length / 2);
      return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
  }, { def, n: caso.n, modo: caso.modo, ms: caso.ms, aquecer: caso.aquecer, isolar: !!caso.isolar, esperarQuadros: caso.esperarQuadros || 0 });
  const loadDepois = loadavg()[0];
  const linha = {
    quando: new Date().toISOString(),
    lote,
    papel: caso.papel,
    pista: caso.pista,
    n: caso.n,
    modo: caso.modo,
    cpu: caso.cpu,
    load1_antes: loadAntes,
    load1_depois: loadDepois,
    ...resultado.corrida,
    isolamento: resultado.isolamento,
  };
  appendFileSync(saida, JSON.stringify(linha) + "\n");
  console.log(JSON.stringify(linha));
  return linha;
}

async function isolarNaPagina(page, caso) {
  const def = definicaoDaPista(B, caso.pista);
  const loadAntes = loadavg()[0];
  const isolamento = await page.evaluate(async ({ def, n }) => {
    const garantir = (ok, msg) => { if (!ok) throw new Error(msg); };
    const quadro = () => new Promise((r) => requestAnimationFrame(r));
    const ate = async (pred, teto = 90000) => {
      const fim = performance.now() + teto;
      while (!pred()) {
        garantir(performance.now() < fim, "espera esgotada");
        await quadro();
      }
    };
    Math.random = () => 0.123456789;
    const quantas = document.getElementById("teste-quantas");
    quantas.value = String(n);
    quantas.dispatchEvent(new Event("input", { bubbles: true }));
    window.k210.escolherModoDoTeste("simples");
    const erro = window.k210.aoTestar(def, () => {});
    garantir(!erro, erro || "aoTestar");
    await ate(() => window.testeDoEditor.sim && window.testeDoEditor.sim.bolinhas.length === n);
    window.k210.verPistaToda();
    document.getElementById("teste-largar").click();
    await ate(() => window.testeDoEditor.sim.largou);
    const tAquece = performance.now();
    while (performance.now() - tAquece < 500) await quadro();
    const teste = window.testeDoEditor;
    teste.rodando = false;
    teste.pausado = true;
    const { passo } = await import("./fisica.js");
    const sim = teste.sim;
    const nPassos = 120;
    const f0 = performance.now();
    for (let i = 0; i < nPassos; i++) passo(sim);
    const f1 = performance.now();
    const medirDesenho = async (modo) => {
      window.k210.escolherModoDoTeste(modo);
      teste.pausado = true;
      window.k210.retomar();
      if (modo === "3d") await ate(() => teste.desenho, 90000);
      const aquece = performance.now();
      const amostrasAquece = [];
      window.k210Amostra = (...a) => amostrasAquece.push(a);
      while (amostrasAquece.length < 2 && performance.now() - aquece < 12000) await quadro();
      const amostras = [];
      window.k210Amostra = (...a) => amostras.push(a);
      const d0 = performance.now();
      const janela = modo === "3d" ? 4000 : 1500;
      while (performance.now() - d0 < janela) await quadro();
      window.k210Amostra = null;
      teste.rodando = false;
      const parede = (performance.now() - d0) / 1000;
      const desenho = amostras.map((a) => a[1]);
      const fisica = amostras.map((a) => a[0]);
      return {
        modo,
        fps: amostras.length / parede,
        desenho_ms_mediana: medianaLocal(desenho),
        fisica_ms_mediana: medianaLocal(fisica),
        quadros: amostras.length,
      };
    };
    const d2 = await medirDesenho("simples");
    const d3 = await medirDesenho("3d");
    window.k210.sairDoTeste();
    return {
      fisica_ms_por_passo: (f1 - f0) / nPassos,
      fisica_passos_por_s: nPassos / ((f1 - f0) / 1000),
      desenho_2d: d2,
      desenho_3d: d3,
    };
    function medianaLocal(xs) {
      if (!xs.length) return null;
      const s = xs.toSorted((a, b) => a - b);
      const m = Math.floor(s.length / 2);
      return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    }
  }, { def, n: caso.n });
  const linha = {
    quando: new Date().toISOString(),
    lote,
    papel: "isolar",
    pista: caso.pista,
    n: caso.n,
    cpu: caso.cpu,
    load1_antes: loadAntes,
    load1_depois: loadavg()[0],
    ...isolamento,
  };
  appendFileSync(saida, JSON.stringify(linha) + "\n");
  console.log(JSON.stringify(linha));
}

let browser;
try {
  browser = await chromium.launch({
    executablePath: CHROME,
    headless: false,
    args: [
      "--disable-gpu",
      "--disable-accelerated-2d-canvas",
      "--disable-gpu-rasterization",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-default-browser-check",
      "--window-size=1280,720",
    ],
  });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const erros = [];
  page.on("pageerror", (e) => erros.push(e.message));
  await page.addInitScript(() => { Math.random = () => 0.123456789; });
  await page.goto(origem + "/", { waitUntil: "load" });
  await page.waitForFunction(() => window.k210 && window.testeDoEditor);
  const gpu = await gpuDesligada(page);
  console.log(JSON.stringify({ ambiente: "Chrome " + browser.version(), gpu, load1: loadavg()[0], lote }));
  if (gpu.webgl && !/swiftshader|llvmpipe|softpipe|software/i.test(gpu.renderer)) {
    console.log(JSON.stringify({ aviso: "renderer nao parece software", renderer: gpu.renderer }));
  }
  let cpuAtual = null;
  const cdp = await ctx.newCDPSession(page);
  for (const caso of casos) {
    const carga = loadavg()[0];
    if (carga > 60) throw new Error(`load1 ${carga} acima de 60: parei o lote`);
    if (caso.cpu !== cpuAtual) {
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: caso.cpu });
      cpuAtual = caso.cpu;
    }
    if (caso.isolar || lote === "isolar") await isolarNaPagina(page, caso);
    else await medirCaso(page, caso);
    if (erros.length) throw new Error("erro de página: " + erros.join(" | "));
  }
} finally {
  await browser?.close();
  servidor.close();
}
