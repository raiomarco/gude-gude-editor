import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir, loadavg } from "node:os";
import { extname, join } from "node:path";
import { setTimeout as esperar } from "node:timers/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

// A liderança pode pedir troca de plano: parar antes da primeira tomada do próximo trio.
if (process.env.ARC_ENSAIO === "0" && existsSync(new URL("../pausa-bateria.flag", import.meta.url))) {
  console.error("PAUSA_SOLICITADA: encerrando antes da próxima tomada.");
  process.exit(75);
}

// Controle externo à região cronometrada: Windows não fornece loadavg útil.
function checarAmbiente() {
  const roteiro = fileURLToPath(new URL("./ambiente.ps1", import.meta.url));
  return JSON.parse(execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", roteiro, "-Raiz", String(process.pid)], {
    encoding: "utf8", windowsHide: true, stdio: ["ignore", "pipe", "inherit"],
  }));
}

async function carregarPlaywright() {
  const candidatos = [
    process.env.PLAYWRIGHT_CORE,
    "playwright-core",
    join(homedir(), ".cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs"),
  ].filter(Boolean);
  let ultimoErro;
  for (const c of candidatos) {
    try {
      const spec = c === "playwright-core" || c.startsWith("file:") ? c : pathToFileURL(c).href;
      return await import(spec);
    } catch (e) {
      ultimoErro = e;
    }
  }
  throw new Error(`playwright-core não encontrado (defina PLAYWRIGHT_CORE): ${ultimoErro?.message || ultimoErro}`);
}

function descobrirChromiumPadrao() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM;
  const wrapperLinux = fileURLToPath(new URL("./chromium.sh", import.meta.url));
  if (process.platform === "linux" && existsSync("/usr/bin/chromium")) {
    return process.env.F139_SEM_SYSTEMD === "1" ? "/usr/bin/chromium" : wrapperLinux;
  }
  const caches =
    process.platform === "darwin"
      ? [join(homedir(), "Library/Caches/ms-playwright")]
      : process.platform === "win32"
      ? [join(process.env.LOCALAPPDATA || join(homedir(), "AppData/Local"), "ms-playwright")]
      : [join(homedir(), ".cache/ms-playwright")];
  for (const raiz of caches) {
    if (!existsSync(raiz)) continue;
    const dirs = readdirSync(raiz).filter((d) => d.startsWith("chromium-")).sort().reverse();
    for (const d of dirs) {
      const bins = [
        join(raiz, d, "chrome-mac-arm64/Chromium.app/Contents/MacOS/Chromium"),
        join(raiz, d, "chrome-mac/Chromium.app/Contents/MacOS/Chromium"),
        join(raiz, d, "chrome-linux/chrome"),
        join(raiz, d, "chrome-win/chrome.exe"),
      ];
      for (const b of bins) if (existsSync(b)) return b;
    }
  }
  return undefined;
}

function horaBrasilia() {
  const brt = new Date(Date.now() - 3 * 3600 * 1000);
  return brt.toISOString().replace("Z", "-03:00");
}

const { chromium } = await carregarPlaywright();

const [
  modo,
  saida,
  perfilOuMotor = "software",
  candidataRef = process.env.CURTA_REF || "57109e54",
  baseRefArg = process.env.BASE_REF || "d0b95eca",
  workerRefArg = process.env.WORKER_REF || "origin/pr/worker-testar",
  longaRefArg = process.env.LONGA_REF || "7653e8c2",
] = process.argv.slice(2);
assert(
  ["imagem", "ganho"].includes(modo) && saida,
  "Uso: node navegador.mjs <imagem|ganho> <saida.jsonl> [software|rtx|sem-worker|com-worker] [candidata] [baseRef] [workerRef] [longaRef]"
);

function gitRev(ref) {
  return execFileSync("git", ["rev-parse", ref], { encoding: "utf8", windowsHide: true }).trim();
}
function gitMergeTree(a, b) {
  return execFileSync("git", ["merge-tree", "--write-tree", a, b], { encoding: "utf8", windowsHide: true }).trim().split(/\s+/)[0];
}
function commitSintetico(tree, p1, p2) {
  return execFileSync("git", ["commit-tree", tree, "-p", p1, "-p", p2, "-m", "temp-merge"], { encoding: "utf8", windowsHide: true }).trim();
}
function empilharPrs(baseCommit, refs) {
  let atual = baseCommit;
  for (const r of refs) {
    const h = gitRev(r);
    const t = gitMergeTree(atual, h);
    atual = commitSintetico(t, atual, h);
  }
  return atual;
}

const empilharPreparo = process.env.F139_EMPILHAR_PREPARO === "1";
const prsPreparo = ["origin/pr/grade-fina", "origin/pr/preparar-pista", "origin/pr/grade-laco"];

const baseCommitPuro = gitRev(baseRefArg);
const implCommitPuro = gitRev(candidataRef);
const longaCommitPuro = gitRev(longaRefArg);
const wbaseCommitPuro = gitRev(workerRefArg);

const baseCommit = empilharPreparo ? empilharPrs(baseCommitPuro, prsPreparo) : baseCommitPuro;
const implTree = gitMergeTree(baseCommit, implCommitPuro);
const longaTree = gitMergeTree(baseCommit, longaCommitPuro);
const wbaseCommit = empilharPreparo ? empilharPrs(wbaseCommitPuro, prsPreparo) : wbaseCommitPuro;
const wimplTree = gitMergeTree(wbaseCommit, implCommitPuro);
const wlongaTree = gitMergeTree(wbaseCommit, longaCommitPuro);

const arvores = {
  base: baseCommit,
  ap: baseCommit,
  impl: implTree,
  curta: implTree,
  longa: longaTree,
  wbase: wbaseCommit,
  wap: wbaseCommit,
  wimpl: wimplTree,
  wcurta: wimplTree,
  wlonga: wlongaTree,
};

const pistas = (process.env.F139_PISTAS ? process.env.F139_PISTAS.split(",") : ["tudo-caro", "cima4", "canhoes-198"]).filter(Boolean);
const defsEstresse = {
  "tudo-caro": JSON.parse(readFileSync(new URL("../pistas-estresse/tudo-caro.json", import.meta.url), "utf8")),
  "canhoes-198": JSON.parse(readFileSync(new URL("../pistas-estresse/canhoes-198.json", import.meta.url), "utf8")),
};

const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};

function instrumentar(nome, texto) {
  if (nome === "editor.js") {
    assert(texto.includes("function conferirCampo(an) {"), "conferirCampo não encontrado em editor.js");
    return (
      texto.replace(
        "function conferirCampo(an) {",
        "function conferirCampo(an) { if (window.__f139LiberarCampo) { an.erros = an.erros.filter((e) => !e.campo); an.foraDoCampo = new Set(); an.ok = an.erros.length === 0; return; }"
      ) +
      "\nwindow.__f139Editor = { abrirDefinicao, pontoDaBandeiraNaPeca, blocoPorId, transformacao };\n"
    );
  }
  if (nome === "externo.js") {
    assert(texto.includes("async function recomecar(manterCamera = false) {"), "recomecar não encontrado em externo.js");
    assert(
      texto.includes("lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], BOLINHAS_NO_CHECKPOINT)"),
      "chamada lugaresNoCheckpoint não encontrada em externo.js"
    );
    return (
      texto
        .replace(
          "lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], BOLINHAS_NO_CHECKPOINT)",
          "(() => { const __tl = performance.now(); const __res = lugaresNoCheckpoint(teste.pista, teste.checkpoints[teste.comeco], BOLINHAS_NO_CHECKPOINT); window.__f139UltimoLugaresMs = performance.now() - __tl; return __res; })()"
        )
        .replace(
          "async function recomecar(manterCamera = false) {",
          `window.__f139RecomecarLog = [];
window.__f139UltimoLugaresMs = 0;
async function recomecar(manterCamera = false) {
  window.__f139UltimoLugaresMs = 0;
  const __t0 = performance.now();
  const __r = await __f139RecomecarInterno(manterCamera);
  window.__f139RecomecarLog.push({
    ms: performance.now() - __t0,
    lugaresMs: window.__f139UltimoLugaresMs,
    manterCamera,
    comeco: teste.comeco,
    bolinhas: teste.sim ? teste.sim.bolinhas.length : 0,
    worker: !!teste.motor,
    erro: !!teste.erro,
  });
  return __r;
}
async function __f139RecomecarInterno(manterCamera = false) {`
        ) +
      "\nwindow.__f139Teste = { teste, desenharQuadroDoTeste, desenharQuadroDoWorker: typeof desenharQuadroDoWorker === \"function\" ? desenharQuadroDoWorker : null, verPistaToda, bandeirasDoTeste, naTelaDoTeste, bandeiraNoTeste };\n"
    );
  }
  return texto;
}

function criarServidorGit() {
  const cache = new Map();
  const server = createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    const [, chaveArvore, ...resto] = u.pathname.split("/");
    const arvore = arvores[chaveArvore];
    const rel = resto.join("/") || "index.html";
    if (!arvore || rel.includes("..")) {
      res.writeHead(404).end();
      return;
    }
    const chave = `${arvore}:${rel}`;
    if (!cache.has(chave)) {
      try {
        let buf = execFileSync("git", ["show", chave], {
          maxBuffer: 32 * 1024 * 1024,
          windowsHide: true,
          stdio: ["ignore", "pipe", "ignore"],
        });
        if (rel === "editor.js" || rel === "externo.js") {
          buf = Buffer.from(instrumentar(rel, buf.toString("utf8")), "utf8");
        }
        cache.set(chave, buf);
      } catch {
        cache.set(chave, null);
      }
    }
    const corpo = cache.get(chave);
    if (!corpo) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": mime[extname(rel)] || "application/octet-stream" });
    res.end(corpo);
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok({ server, porta: server.address().port })));
}

function argsGpu(perfil) {
  const comuns = [
    "--window-size=1440,980",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ];
  if (process.platform === "linux") {
    comuns.push("--ozone-platform=x11", "--no-sandbox");
  }
  if (perfil === "rtx") {
    return [
      ...comuns,
      "--enable-gpu",
      "--use-gl=angle",
      "--use-angle=vulkan",
      "--enable-features=Vulkan,VulkanFromANGLE",
      "--disable-vulkan-surface",
    ];
  }
  if (perfil === "nativo") {
    return [...comuns, "--enable-gpu"];
  }
  return [...comuns, "--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization"];
}

const chromeExec = descobrirChromiumPadrao();
const tetoLoad = Number(process.env.F139_MAX_LOAD1 || 60);

async function abrirChromium(perfil) {
  while (loadavg()[0] > tetoLoad) await esperar(15000);
  const load1 = loadavg()[0];
  const hora = horaBrasilia();
  const headless = process.env.F139_HEADLESS === "1";
  const browser = await chromium.launch({
    ...(chromeExec ? { executablePath: chromeExec } : {}),
    headless,
    args: argsGpu(perfil),
  });
  try {
    execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL("./verificar-processos.ps1", import.meta.url)), "-Raiz", String(process.pid)], { windowsHide: true, stdio: "inherit" });
  } catch (e) { await browser.close(); throw e; }
  const cdp = await browser.newBrowserCDPSession();
  const { gpu } = await cdp.send("SystemInfo.getInfo");
  const renderer = gpu.auxAttributes?.glRenderer || "";
  const canvas = gpu.featureStatus?.["2d_canvas"] || "";
  if (perfil === "rtx") {
    assert(/RTX/i.test(renderer) && canvas === "enabled", `Perfil RTX esperado: ${JSON.stringify({ renderer, canvas })}`);
  } else if (perfil === "nativo") {
    assert(canvas.startsWith("enabled"), `Canvas acelerado esperado no perfil nativo: ${JSON.stringify({ renderer, canvas })}`);
  } else {
    assert(canvas === "disabled_software", `Perfil software esperado: ${JSON.stringify({ renderer, canvas })}`);
  }
  return { browser, load1, hora, renderer, canvas, chrome: browser.version() };
}

function initDeterministico(congelarRaf) {
  Math.random = () => (123456789 - 100000000 + 0.5) / 4194967295;
  if (congelarRaf) {
    let seq = 0;
    const fila = new Map();
    window.requestAnimationFrame = (fn) => {
      fila.set(++seq, fn);
      return seq;
    };
    window.cancelAnimationFrame = (id) => fila.delete(id);
    window.__f139LimparRaf = () => fila.clear();
  }
}

async function prepararPagina(browser, porta, rota, usarWorker, congelarRaf, dpr = 1) {
  const origem = `http://127.0.0.1:${porta}`;
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: dpr });
  await ctx.route("**/*", (r) => (r.request().url().startsWith(origem) ? r.continue() : r.abort()));
  await ctx.addInitScript(initDeterministico, congelarRaf);
  const erros = [];
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(String(e?.message || e)));
  const sufixo = usarWorker ? "?worker=1" : "";
  await page.goto(`${origem}/${rota}/index.html${sufixo}`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForFunction(() => window.__f139Editor && window.__f139Teste && window.editorDeCima, null, {
    polling: 50,
    timeout: 45000,
  });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  return { ctx, page, erros };
}

async function comPaginaPronta(perfil, porta, rota, usarWorker, congelarRaf, dpr, fn) {
  let ultimoErro;
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    const sessao = await abrirChromium(perfil);
    let carregou = false;
    try {
      const pag = await prepararPagina(sessao.browser, porta, rota, usarWorker, congelarRaf, dpr);
      execFileSync("pwsh", ["-NoProfile", "-NonInteractive", "-File", fileURLToPath(new URL("./verificar-processos.ps1", import.meta.url)), "-Raiz", String(process.pid)], { windowsHide: true, stdio: "inherit" });
      carregou = true;
      return await fn(sessao, pag);
    } catch (e) {
      ultimoErro = e;
      if (carregou || tentativa === 3) throw e;
      await esperar(2000);
    } finally {
      await sessao.browser.close().catch(() => {});
    }
  }
  throw ultimoErro;
}

async function configurarPistaECheckpoints(page, idPista, quantosCheckpoints) {
  const def = idPista === "cima4" ? null : defsEstresse[idPista];
  return page.evaluate(
    async ({ idPista, def, quantosCheckpoints }) => {
      const B = await import("./blocos.js");
      const F = await import("./fisica.js");
      const { abrirDefinicao, pontoDaBandeiraNaPeca, blocoPorId, transformacao } = window.__f139Editor;
      window.__f139LiberarCampo = idPista === "cima4";
      abrirDefinicao(def || B.PISTAS_OFICIAIS[idPista]);
      const an = window.editorDeCima.analise;
      if (!an || !an.pista) throw new Error("Análise indisponível após abrirDefinicao");
      const todosComChao = an.pista.blocos.filter((b) => !B.BLOCOS[b.tipo]?.solto);
      const intermediarios = todosComChao.filter(
        (b) => b.tipo !== "canhao" && b.tipo !== "comeco" && !String(b.tipo).startsWith("final")
      );
      const semCanhao = todosComChao.filter((b) => b.tipo !== "canhao");
      const listaBase =
        intermediarios.length >= quantosCheckpoints
          ? intermediarios
          : semCanhao.length >= quantosCheckpoints
          ? semCanhao
          : todosComChao;
      const escolhidos = [];
      const alvos = quantosCheckpoints === 1 ? [0.67] : [0.33, 0.67];
      for (const frac of alvos) {
        const start = Math.min(listaBase.length - 1, Math.floor(listaBase.length * frac));
        let achou = null;
        for (let off = 0; off < listaBase.length; off++) {
          const cand = listaBase[(start + off) % listaBase.length];
          if (escolhidos.some((e) => e.id === cand.id)) continue;
          const pt = pontoDaBandeiraNaPeca(cand.id);
          if (!pt) continue;
          if (escolhidos.some((e) => Math.hypot(e.wx - pt[0], e.wy - pt[1]) < 250)) continue;
          const lugares = F.lugaresNoCheckpoint(an.pista, pt, 30);
          if (lugares.length >= 10) {
            achou = { id: cand.id, tipo: cand.tipo, wx: pt[0], wy: pt[1], nLugares: lugares.length };
            break;
          }
        }
        if (!achou) throw new Error(`Não achou checkpoint válido (${frac}) em ${idPista}`);
        escolhidos.push(achou);
      }
      window.editorDeCima.rascunho.checkpoints = escolhidos.map((e) => {
        const T = transformacao(blocoPorId(e.id));
        const dx = e.wx - T.x, dy = e.wy - T.y;
        const c = Math.cos(-T.angulo), s = Math.sin(-T.angulo);
        return { bloco: e.id, x: dx * c - dy * s, y: dx * s + dy * c };
      });
      return escolhidos;
    },
    { idPista, def, quantosCheckpoints }
  );
}

async function rodarImagem(perfil) {
  assert(["software", "rtx", "nativo"].includes(perfil), `Perfil inválido: ${perfil}`);
  const { server, porta } = await criarServidorGit();
  const registros = [];
  const totalTomadas = Number(process.env.F139_TOMADAS || 5);
  const dprs = (process.env.F139_DPRS ? process.env.F139_DPRS.split(",").map(Number) : [1, 2]).filter((d) => d === 1 || d === 2);
  const workers = (process.env.F139_WORKERS
    ? process.env.F139_WORKERS.split(",").map((x) => x === "1" || x === "true" || x === "com-worker")
    : [false, true]);
  const modosVisuais = (process.env.F139_MODOS ? process.env.F139_MODOS.split(",") : ["simples", "3d"]).filter(Boolean);
  try {
    for (const usarWorker of workers) {
      for (const dpr of dprs) {
        for (let tomada = 1; tomada <= totalTomadas; tomada++) {
          for (const idPista of pistas) {
            for (const modoVisual of modosVisuais) {
              const ordem = tomada % 2 === 1 ? ["A", "B"] : ["B", "A"];
              for (const lado of ordem) {
                const rota = usarWorker ? (lado === "A" ? "wbase" : "wimpl") : (lado === "A" ? "base" : "impl");
                await comPaginaPronta(perfil, porta, rota, usarWorker, true, dpr, async ({ load1, hora, renderer, canvas, chrome }, { ctx, page, erros }) => {
                  const cps = await configurarPistaECheckpoints(page, idPista, 1);
                  const captura = await page.evaluate(async ({ modoVisual, usarWorker }) => {
                    const F = await import("./fisica.js");
                    const { teste, desenharQuadroDoTeste, desenharQuadroDoWorker } = window.__f139Teste;
                    document.querySelector(`[data-modo="${modoVisual}"]`).click();
                    window.__f139RecomecarLog.length = 0;
                    document.querySelector("#ed-testar").click();
                    const prazo = Date.now() + 60000;
                    while (window.__f139RecomecarLog.length < 1 && !teste.erro && Date.now() < prazo) {
                      await new Promise((r) => setTimeout(r, 10));
                    }
                    if (teste.erro || !teste.sim || teste.comeco !== 0) {
                      throw new Error(`Falha ao abrir Testar no checkpoint: erro=${teste.erro} comeco=${teste.comeco}`);
                    }
                    if (Boolean(teste.motor) !== usarWorker) {
                      throw new Error(`Worker divergente: esperado=${usarWorker} atual=${Boolean(teste.motor)}`);
                    }
                    if (usarWorker && !desenharQuadroDoWorker) {
                      throw new Error("desenharQuadroDoWorker ausente com worker=1");
                    }
                    window.__f139LimparRaf();

                    async function sha256Tela() {
                      const tela = document.getElementById("teste-tela");
                      const copia = new OffscreenCanvas(tela.width, tela.height);
                      const g = copia.getContext("2d", { willReadFrequently: true });
                      g.drawImage(tela, 0, 0);
                      const rgba = g.getImageData(0, 0, copia.width, copia.height).data;
                      let algum = false;
                      for (let i = 0; i < rgba.length; i += 64) {
                        if (rgba[i] !== 0) { algum = true; break; }
                      }
                      if (!algum) throw new Error("Canvas vazio");
                      const dig = await crypto.subtle.digest("SHA-256", rgba);
                      return Array.from(new Uint8Array(dig), (b) => b.toString(16).padStart(2, "0")).join("");
                    }

                    async function sha256Estado(sim) {
                      const dados = new Float64Array(2 + sim.bolinhas.length * 8);
                      dados[0] = sim.passos;
                      dados[1] = sim.largou ? 1 : 0;
                      let k = 2;
                      for (const b of sim.bolinhas) {
                        dados[k++] = b.x; dados[k++] = b.y; dados[k++] = b.g;
                        dados[k++] = b.ax; dados[k++] = b.ay; dados[k++] = b.ag;
                        dados[k++] = b.viva ? 1 : 0; dados[k++] = b.chegou ? 1 : 0;
                      }
                      const dig = await crypto.subtle.digest("SHA-256", dados);
                      return Array.from(new Uint8Array(dig), (b) => b.toString(16).padStart(2, "0")).join("");
                    }

                    let relogio = 1000;
                    Object.defineProperty(performance, "now", { configurable: true, value: () => relogio });
                    teste.ultimo = 1000;
                    teste.acumulado = 0;
                    if (teste.motor) {
                      await desenharQuadroDoWorker(1000);
                    } else {
                      desenharQuadroDoTeste(1000);
                    }
                    if (teste.erro || teste.modo !== modoVisual || teste.sim.passos !== 0) {
                      throw new Error(`Quadro 0 inválido: modo=${teste.modo} passos=${teste.sim.passos}`);
                    }
                    const tela = document.getElementById("teste-tela");
                    const hashParado = await sha256Tela();
                    const cam = { x: teste.cam.x, y: teste.cam.y, zoom: teste.cam.zoom };
                    const estado0 = await sha256Estado(teste.sim);
                    const ass0 = teste.motor ? null : F.assinatura(teste.sim);

                    document.querySelector("#teste-largar").click();
                    if (!teste.motor && !teste.sim.largou) throw new Error("Não largou no checkpoint");
                    relogio = 1020;
                    if (teste.motor) {
                      await desenharQuadroDoWorker(1020);
                    } else {
                      desenharQuadroDoTeste(1020);
                    }
                    if (teste.erro || teste.modo !== modoVisual || !teste.sim.largou || teste.sim.passos !== 1) {
                      throw new Error(`Quadro 1 largando inválido: modo=${teste.modo} largou=${teste.sim.largou} passos=${teste.sim.passos}`);
                    }
                    const hashLargada = await sha256Tela();
                    const estado1 = await sha256Estado(teste.sim);
                    const ass1 = teste.motor ? null : F.assinatura(teste.sim);
                    return {
                      bolinhas: teste.sim.bolinhas.length,
                      telaLargura: tela.width,
                      telaAltura: tela.height,
                      dprEfetivo: Math.min(2, window.devicePixelRatio || 1),
                      cam,
                      estado0,
                      estado1,
                      ass0,
                      ass1,
                      hashParado,
                      hashLargada,
                    };
                  }, { modoVisual, usarWorker });

                  assert.equal(captura.dprEfetivo, dpr, `DPR efetivo divergente: ${captura.dprEfetivo} !== ${dpr}`);
                  assert.equal(captura.telaLargura, 1280 * dpr, `Largura de tela inesperada: ${captura.telaLargura}`);
                  assert.equal(captura.telaAltura, 900 * dpr, `Altura de tela inesperada: ${captura.telaAltura}`);
                  assert.deepEqual(erros, [], `Erros na página: ${JSON.stringify(erros)}`);
                  const reg = {
                    tipo: "imagem",
                    perfil,
                    worker: usarWorker,
                    dpr,
                    pista: idPista,
                    modo: modoVisual,
                    tomada,
                    lado,
                    hora,
                    load1: +load1.toFixed(2),
                    renderer,
                    canvas,
                    chrome,
                    cp: cps[0],
                    ...captura,
                  };
                  registros.push(reg);
                  appendFileSync(saida, JSON.stringify(reg) + "\n");
                  await ctx.close();
                });
              }
            }
          }
        }

        for (const idPista of pistas) {
          for (const modoVisual of modosVisuais) {
            const deA = registros.filter(
              (r) => r.worker === usarWorker && r.dpr === dpr && r.pista === idPista && r.modo === modoVisual && r.lado === "A"
            );
            const deB = registros.filter(
              (r) => r.worker === usarWorker && r.dpr === dpr && r.pista === idPista && r.modo === modoVisual && r.lado === "B"
            );
            assert.equal(deA.length, totalTomadas);
            assert.equal(deB.length, totalTomadas);
            const setParadoA = new Set(deA.map((r) => r.hashParado));
            const setLargadaA = new Set(deA.map((r) => r.hashLargada));
            for (const r of deB) {
              assert.deepEqual(r.cam, deA[0].cam, `Câmera divergente em ${idPista}/${modoVisual}/dpr${dpr}/w${usarWorker}`);
              assert.equal(r.estado0, deA[0].estado0, `Estado 0 divergente em ${idPista}/${modoVisual}/dpr${dpr}/w${usarWorker}`);
              assert.equal(r.estado1, deA[0].estado1, `Estado 1 divergente em ${idPista}/${modoVisual}/dpr${dpr}/w${usarWorker}`);
              assert.equal(r.ass0, deA[0].ass0, `Assinatura 0 divergente em ${idPista}/${modoVisual}/dpr${dpr}/w${usarWorker}`);
              assert.equal(r.ass1, deA[0].ass1, `Assinatura 1 divergente em ${idPista}/${modoVisual}/dpr${dpr}/w${usarWorker}`);
              assert(setParadoA.has(r.hashParado), `Hash parado exclusivo em B (${perfil} w${usarWorker ? 1 : 0} dpr${dpr} ${idPista} ${modoVisual}): ${r.hashParado}`);
              assert(setLargadaA.has(r.hashLargada), `Hash largada exclusivo em B (${perfil} w${usarWorker ? 1 : 0} dpr${dpr} ${idPista} ${modoVisual}): ${r.hashLargada}`);
            }
          }
        }
      }
    }
  } finally {
    await new Promise((r) => server.close(r));
  }
}

async function medirTomadaGanho(porta, lado, usarWorker, idPista, perfilGanho) {
  const mapaRotas = usarWorker
    ? { A: "wbase", B: "wcurta", C: "wlonga", "A'": "wap" }
    : { A: "base", B: "curta", C: "longa", "A'": "ap" };
  const rota = mapaRotas[lado];
  assert(rota, `Lado inválido: ${lado}`);
  return comPaginaPronta(perfilGanho, porta, rota, usarWorker, false, 1, async ({ load1, hora, renderer, canvas, chrome }, { ctx, page, erros }) => {
    const cps = await configurarPistaECheckpoints(page, idPista, 2);

    await page.evaluate(async (usarWorker) => {
      const { teste } = window.__f139Teste;
      window.__f139RecomecarLog.length = 0;
      document.querySelector('[data-modo="simples"]').click();
      document.querySelector("#ed-testar").click();
      const prazo = Date.now() + 60000;
      while (window.__f139RecomecarLog.length < 1 && !teste.erro && Date.now() < prazo) {
        await new Promise((r) => setTimeout(r, 10));
      }
      const l0 = window.__f139RecomecarLog[0];
      if (!l0 || l0.erro || l0.comeco !== 0 || l0.bolinhas < 10 || l0.worker !== usarWorker) {
        throw new Error(`Abertura inicial inválida: ${JSON.stringify(l0)}`);
      }
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
    }, usarWorker);

    const alvoClique = await page.evaluate(() => {
      const { teste, bandeirasDoTeste, naTelaDoTeste, bandeiraNoTeste } = window.__f139Teste;
      const lista = bandeirasDoTeste(teste.sim);
      const b1 = lista.find((b) => b.qual === 1);
      if (!b1) throw new Error("Bandeira do checkpoint 1 não encontrada");
      teste.cam.x = b1.p[0];
      teste.cam.y = b1.p[1];
      teste.cam.zoom = 0.25;
      const [sx, sy] = naTelaDoTeste(b1.p[0], b1.p[1]);
      for (const [ox, oy] of [[20, -30], [10, -25], [30, -35], [5, -15], [45, -45]]) {
        const cx = Math.round(sx + ox), cy = Math.round(sy + oy);
        if (cx >= 20 && cx <= 1260 && cy >= 80 && cy <= 880 && bandeiraNoTeste(cx, cy) === 1) {
          return { cx, cy };
        }
      }
      throw new Error(`Não achou coordenada clicável exclusiva para bandeira 1 em (${sx}, ${sy})`);
    });

    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

    // 1. Troca de checkpoint (clique real na bandeira do checkpoint 1)
    const inicioMedida = new Date().toISOString();
    await page.mouse.click(alvoClique.cx, alvoClique.cy);
    const trocar = await page.evaluate(async (usarWorker) => {
      const { teste } = window.__f139Teste;
      const prazo = Date.now() + 60000;
      while (window.__f139RecomecarLog.length < 2 && !teste.erro && Date.now() < prazo) {
        await new Promise((r) => setTimeout(r, 5));
      }
      const l1 = window.__f139RecomecarLog[1];
      if (!l1 || l1.erro || l1.comeco !== 1 || l1.bolinhas < 10 || l1.worker !== usarWorker) {
        throw new Error(`Troca de checkpoint inválida: ${JSON.stringify(l1)}`);
      }
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      return l1;
    }, usarWorker);

    // 2. Recomeçar no checkpoint (clique real em #teste-recomecar)
    await page.click("#teste-recomecar");
    const recomecar = await page.evaluate(async (usarWorker) => {
      const { teste } = window.__f139Teste;
      const prazo = Date.now() + 60000;
      while (window.__f139RecomecarLog.length < 3 && !teste.erro && Date.now() < prazo) {
        await new Promise((r) => setTimeout(r, 5));
      }
      const l2 = window.__f139RecomecarLog[2];
      if (!l2 || l2.erro || l2.comeco !== 1 || l2.bolinhas < 10 || l2.worker !== usarWorker) {
        throw new Error(`Recomeçar no checkpoint inválido: ${JSON.stringify(l2)}`);
      }
      return l2;
    }, usarWorker);

    assert.deepEqual(erros, [], `Erros na página durante ganho: ${JSON.stringify(erros)}`);
    await ctx.close();
    return {
      hora,
      inicioMedida,
      fimMedida: new Date().toISOString(),
      load1: +load1.toFixed(2),
      renderer,
      canvas,
      chrome,
      empilharPreparo,
      cps: cps.map((c) => `${c.id}:${c.tipo}(${c.nLugares})`),
      trocarMs: +trocar.ms.toFixed(3),
      recomecarMs: +recomecar.ms.toFixed(3),
      trocarLugaresMs: +trocar.lugaresMs.toFixed(3),
      recomecarLugaresMs: +recomecar.lugaresMs.toFixed(3),
    };
  });
}

async function rodarGanho(motorModo) {
  assert(["sem-worker", "com-worker"].includes(motorModo), `Modo inválido: ${motorModo}`);
  const usarWorker = motorModo === "com-worker";
  const perfilGanho = process.env.F139_PERFIL || (process.platform === "linux" ? "rtx" : "nativo");
  const totalTrios = Number(process.env.F139_TRIOS || 7);
  const versoesMeta = {
    A: { versao: "v2.97", sha: baseCommitPuro },
    B: { versao: "curta", sha: implCommitPuro },
    C: { versao: "longa", sha: longaCommitPuro },
    "A'": { versao: "v2.97", sha: baseCommitPuro },
  };
  const { server, porta } = await criarServidorGit();
  try {
    const trioInicial = Number(process.env.ARC_TRIO_INICIO || 1);
    for (let trio = trioInicial; trio < trioInicial + totalTrios; trio++) {
      const ordem = trio % 2 === 1 ? ["A", "B", "C", "A'"] : ["A'", "C", "B", "A"];
      for (const idPista of pistas) {
        const tomadas = {};
        for (const lado of ordem) {
          const ambiente = checarAmbiente();
          const med = await medirTomadaGanho(porta, lado, usarWorker, idPista, perfilGanho);
          Object.assign(med, ambiente);
          tomadas[lado] = med;
          appendFileSync(
            saida,
            JSON.stringify({
              tipo: "tomada-ganho",
              motor: motorModo,
              worker: usarWorker,
              pista: idPista,
              trio,
              ordem,
              lado,
              ...versoesMeta[lado],
              ...med,
            }) + "\n"
          );
        }
        const paresAcao = [
          ["trocar", "trocarMs"],
          ["recomecar", "recomecarMs"],
          ["trocar_lugares", "trocarLugaresMs"],
          ["recomecar_lugares", "recomecarLugaresMs"],
        ];
        for (const [acao, campo] of paresAcao) {
          const A = tomadas["A"][campo], B = tomadas["B"][campo], C = tomadas["C"][campo], Ap = tomadas["A'"][campo];
          const M = (A + Ap) / 2;
          const ganhoCurta = M > 0 ? (100 * (M - B)) / M : 0;
          const ganhoLonga = M > 0 ? (100 * (M - C)) / M : 0;
          const curtaVsLonga = C > 0 ? (100 * (C - B)) / C : 0;
          const ruido = M > 0 ? (100 * Math.abs(A - Ap)) / M : 0;
          appendFileSync(
            saida,
            JSON.stringify({
              tipo: "trio-ganho",
              hora: tomadas[ordem.at(-1)].hora,
              cpuTotalPct: tomadas[ordem.at(-1)].cpuTotalPct,
              cpuOutrosPct: tomadas[ordem.at(-1)].cpuOutrosPct,
              vmmemWSLNucleos: tomadas[ordem.at(-1)].vmmemWSLNucleos,
              motor: motorModo,
              worker: usarWorker,
              empilharPreparo,
              pista: idPista,
              acao,
              trio,
              ordem,
              A: +A.toFixed(3),
              B: +B.toFixed(3),
              C: +C.toFixed(3),
              Ap: +Ap.toFixed(3),
              M: +M.toFixed(3),
              ganhoPct: +ganhoCurta.toFixed(2),
              ganhoLongaPct: +ganhoLonga.toFixed(2),
              curtaVsLongaPct: +curtaVsLonga.toFixed(2),
              ruidoPct: +ruido.toFixed(2),
              horas: ordem.map((l) => tomadas[l].hora),
              loads: ordem.map((l) => tomadas[l].load1),
            }) + "\n"
          );
        }
      }
    }
  } finally {
    await new Promise((r) => server.close(r));
  }
}

if (modo === "imagem") {
  await rodarImagem(perfilOuMotor);
} else {
  await rodarGanho(perfilOuMotor);
}
