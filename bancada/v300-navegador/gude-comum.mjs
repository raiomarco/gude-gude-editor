// Comum às provas V300-D no Chrome headless (software): servidor via `git show`, sonda v3.0,
// relógio determinístico (página e Worker), gestos CDP, controles plantados e foto RGBA.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
export const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });

export const BASE = process.env.BASE_REF || "4c7ba5b6d39065fd809c0df58795f2675fa250b7";
export const CAND = process.env.CANDIDATA || "70f84389d8508cc4ca39d7103f6864f7bf145e52";

export const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

export const sha = (x) => createHash("sha256").update(x).digest("hex").slice(0, 16);
const lerJson = (u) => JSON.parse(readFileSync(new URL(u, import.meta.url), "utf8"));

export function definicao(id) {
  if (id === "cima4-corte") return lerJson("./cima4-corte.json");
  if (id === "freio-e-barreira") return lerJson("../pistas-teste/freio-e-barreira.json");
  if (id === "freio-barreira-queda") return lerJson("../pistas-teste/freio-barreira-queda.json");
  if (id === "botao-e-porta") return lerJson("../pistas-teste/botao-e-porta.json");
  if (id === "portal-e-encontro") return lerJson("../pistas-teste/portal-e-encontro.json");
  if (id.startsWith("cima")) return null;
  return lerJson(`../pistas-estresse/${id}.json`);
}

export function load1() {
  try {
    return Number(readFileSync("/proc/loadavg", "utf8").split(/\s+/)[0]);
  } catch {
    return null;
  }
}

// Sonda v3.0: só lê e aciona funções do próprio editor/física. Igual nos dois lados.
const SONDA = `
{
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const mira = (b, zoom) => { const c = infoDe(b.id).caixa; cam.zoom = zoom; cam.x = (c.x1 + c.x2) / 2; cam.y = (c.y1 + c.y2) / 2; };
  const CHAVES = [
    "nome","tema","modo","jogo","paredes","ladoDasParedes","blocoDaParede","blocoDoPiso","blocoDoPoste",
    "blocoDoObstaculo","postes","zonas","pisos","obstaculos","turbos","freios","barreiras","rotores",
    "canhoes","funis","bumpers","caixas","arco","blocos","caminho","portais","saidasDePortal","botoes",
    "portas","largada","porteira","vistaDaLargada","chegada","chegadaAtras","paredesTiradas","caixa","limites"
  ];
  const bruto = (k, v) => (v instanceof Map || v instanceof Set ? [...v] : Object.is(v, -0) ? "-0" : v);
  const plano = (k, v) => (k === "ateAsParedes2" ? undefined : bruto(k, v));
  const resumo = (s) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    return (a >>> 0).toString(16) + (b >>> 0).toString(16) + ":" + s.length;
  };
  window.v300 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    verTudo() { marcados = new Set(); mostrarPainel(); verTudo(); },
    camera(x, y, zoom) { cam.x = x; cam.y = y; cam.zoom = zoom; },
    getCam: () => ({ x: cam.x, y: cam.y, zoom: cam.zoom }),
    escolher(k, n, zoom = 0.45) {
      const l = livres(), b = l[Math.floor((l.length * (k + 1)) / (n + 1))];
      marcados = new Set([b.id]); mostrarPainel(); mira(b, zoom); return b.id;
    },
    escolherPorTipo(tipo, zoom = 0.45) {
      const b = rascunho.blocos.find((x) => x.tipo === tipo);
      if (!b) return null;
      marcados = new Set([b.id]); mostrarPainel(); mira(b, zoom); return b.id;
    },
    escolherIds(ids, zoom = 0.35) {
      marcados = new Set(ids); mostrarPainel();
      const b = rascunho.blocos.find((x) => x.id === ids[0]);
      if (b && zoom) mira(b, zoom);
      return ids;
    },
    grupo(k, n, quantas, zoom) {
      const l = livres(), i = Math.floor((l.length * (k + 1)) / (n + 1)), g = l.slice(i, i + quantas);
      marcados = new Set(g.map((b) => b.id)); mostrarPainel(); mira(g[0], zoom); return g[0].id;
    },
    soltarEscolha() { marcados = new Set(); mostrarPainel(); },
    pegavel(id) {
      const c = infoDe(id).caixa, r = tela.getBoundingClientRect(), n = 24;
      let melhor = null;
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
        const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n;
        if (blocoEm(x, y) !== id) continue;
        const [sx, sy] = paraTela(x, y);
        if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy) ||
            document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
        const d = (i - n / 2) ** 2 + (j - n / 2) ** 2;
        if (!melhor || d < melhor[0]) melhor = [d, sx + r.left, sy + r.top];
      }
      return melhor && melhor.slice(1);
    },
    arraste: () => arraste && { tipo: arraste.tipo, ids: (arraste.ids || []).length, moveu: !!arraste.moveu },
    lugar: (id) => { const b = blocoPorId(id); return b ? [b.x, b.y, b.params.giro] : null; },
    blocos: () => rascunho.blocos.map((b) => ({ id: b.id, tipo: b.tipo, x: b.x, y: b.y, params: b.params })),
    contagemTipos: () => {
      const m = {};
      for (const b of rascunho.blocos) m[b.tipo] = (m[b.tipo] || 0) + 1;
      return m;
    },
    contagemPista: () => ({
      freios: (analise.pista.freios || []).length,
      barreiras: (analise.pista.barreiras || []).length,
      portais: (analise.pista.portais || []).length,
      saidasDePortal: (analise.pista.saidasDePortal || []).length,
      botoes: (analise.pista.botoes || []).length,
      portas: (analise.pista.portas || []).length,
      blocos: rascunho.blocos.length,
    }),
    marcar(id) { marcados = new Set([id]); mostrarPainel(); },
    marcados: () => [...marcados],
    quantas: () => rascunho.blocos.length,
    historico: () => [historico.length, refeitos.length],
    podeTestar: () => podeTestar(analise),
    erros: () => analise.erros.map((e) => e.texto),
    avisos: () => analise.avisos.map((e) => e.texto),
    setas: () => setas.length,
    bandeira() {
      rascunho.checkpoints = [];
      const f = rascunho.blocos.find((b) => b.tipo.startsWith("final"));
      const l = f ? infoDe(f.id).caixa : null;
      const d = (b) => { const c = infoDe(b.id).caixa; return Math.hypot(c.x1 - l.x1, c.y1 - l.y1); };
      const ordem = rascunho.blocos.filter((b) => !/^(comeco|final)/.test(b.tipo) && infoDe(b.id)).sort((a, b) => d(a) - d(b));
      for (const b of ordem) {
        const q = pontoDaBandeiraNaPeca(b.id);
        if (!q || pecaComChaoEm(...q) === null) continue;
        mira(b, 0.3); soltarBandeira(...paraTela(...q));
        if (checkpointsNoMundo().length) return [b.id, b.tipo];
      }
      return null;
    },
    semBandeira() { rascunho.checkpoints = []; },
    conteudo() { return JSON.stringify([rascunho.nome, rascunho.autor, rascunho.tema, rascunho.blocos.map(({ id, ...b }) => b)]); },
    pista(semVersao) {
      const p = analise.pista;
      return resumo(JSON.stringify([CHAVES.map((k) => (semVersao && k === "jogo" ? 0 : p[k])), analise.ok, analise.ligacoes, analise.cruzados], plano));
    },
    crua: () => analise.pista,
    estado() {
      return JSON.stringify([
        rascunho.nome, rascunho.tema, rascunho.blocos, rascunho.checkpoints,
        historico.length, refeitos.length,
        analise.erros.map((e) => e.texto), analise.avisos.map((e) => e.texto),
        document.getElementById("ed-situacao").textContent,
        [cam.x, cam.y, cam.zoom], [...marcados],
        document.getElementById("ed-setas").checked,
        resumo(JSON.stringify(setas, plano)),
        v300.pista(),
      ]);
    },
  };
}
`;

// 6 mutantes (erros plantados) distintos
export const MUTANTES = {
  E: ["editor.js", `anotarMudanca(); pendente = "seta"; }`, `anotarMudanca(); }`],
  F: ["fisica.js", `export const FREIO = { normal: 2.5 / 0.3, rapidez: 7, firme: 12 };`, `export const FREIO = { normal: 2.5 / 0.3, rapidez: 4, firme: 8 };`],
  T: ["fisica.js", `const kt = t.forca * b.massa * PASSO;`, `const kt = t.forca * 1.01 * b.massa * PASSO;`],
  B: ["desenho.js", `const COR_DA_BARREIRA = "120, 230, 255";`, `const COR_DA_BARREIRA = "128, 230, 255";`],
  Z: ["fisica.js", `function confirmarCelula(sim, c, k, i, j) {\n  const valor = refazerCelula(sim, c, i, j);`, `function confirmarCelula(sim, c, k, i, j) {\n  let valor = refazerCelula(sim, c, i, j); if ((valor & 1) === 0) valor |= 1; else if ((valor >> 1) > 1) valor -= 2;`],
  P: ["index.html", `<link rel="modulepreload" href="./arte.js">`, `<link rel="modulepreload" href="./arte-inexistente.js">`],
};

function trocarExato(t, de, para, rotulo) {
  assert.equal(t.split(de).length, 2, `âncora de mutação/sonda ausente ou duplicada (${rotulo}): ${de}`);
  return t.replace(de, para);
}

export function lerLado(ref, { mutantes = [], sonda = true, sondaWorker = false } = {}) {
  const m = new Map();
  const arquivos = git("ls-tree", "-r", "--full-tree", "--name-only", ref)
    .toString()
    .split("\n")
    .filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"));
  for (const nome of arquivos) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js") || nome.endsWith(".html")) {
      let t = corpo.toString("utf8");
      for (const k of mutantes) {
        const [arq, de, para] = MUTANTES[k];
        if (arq !== nome) continue;
        t = trocarExato(t, de, para, `mutante ${k}`);
      }
      if (nome === "editor.js" && sonda) t += SONDA;
      if (nome === "teste-worker.js" && sondaWorker) {
        t = trocarExato(
          t,
          "    numeros, extras, eventos, pedacos,",
          "    numeros, extras, eventos, pedacos, assinaturaSonda: assinatura(sim),",
          "worker-assinatura"
        );
      }
      if (nome === "teste-no-worker.js" && sondaWorker) {
        t = trocarExato(
          t,
          '  if ("gradeDosPisos" in m) sim.gradeDosPisos = m.gradeDosPisos;',
          '  if ("gradeDosPisos" in m) sim.gradeDosPisos = m.gradeDosPisos;\n  if ("assinaturaSonda" in m) sim._assinaturaSonda = m.assinaturaSonda;',
          "no-worker-assinatura"
        );
      }
      corpo = Buffer.from(t);
    }
    m.set(nome, corpo);
  }
  return m;
}

export async function servir(specs) {
  const arvores = {};
  for (const [lado, cfg] of Object.entries(specs)) {
    arvores[lado] = lerLado(cfg.ref, cfg);
  }
  const pedidos = [];
  const s = createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (caminho === "/favicon.ico") { res.writeHead(204).end(); return; }
    const [, lado, ...resto] = caminho.split("/");
    const nome = resto.join("/") || "index.html";
    const corpo = arvores[lado]?.get(nome);
    pedidos.push([caminho, corpo ? 200 : 404]);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return {
    origem: `http://127.0.0.1:${s.address().port}`,
    pedidos,
    fechar: () => { s.closeAllConnections(); s.close(); },
  };
}

export function resolverPlaywright() {
  if (process.env.PLAYWRIGHT_CORE && existsSync(process.env.PLAYWRIGHT_CORE)) return process.env.PLAYWRIGHT_CORE;
  for (const c of [
    "/home/raiomarco/.npm/_npx/d6c95a2c1e52845a/node_modules/playwright-core/index.mjs",
    "/home/raiomarco/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs",
    "/home/raiomarco/.npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs",
  ]) if (existsSync(c)) return c;
  throw new Error("playwright-core não encontrado; defina PLAYWRIGHT_CORE");
}

export function resolverChromium() {
  if (process.env.CHROMIUM && existsSync(process.env.CHROMIUM)) return process.env.CHROMIUM;
  for (const c of [
    "/usr/bin/chromium",
    "/home/raiomarco/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
  ]) if (existsSync(c)) return c;
  throw new Error("Chromium não encontrado; defina CHROMIUM");
}

export async function chrome() {
  const { chromium } = await import(pathToFileURL(resolverPlaywright()).href);
  const b = await chromium.launch({
    headless: true,
    executablePath: resolverChromium(),
    args: [
      "--mute-audio",
      "--disable-gpu",
      "--disable-accelerated-2d-canvas",
      "--disable-gpu-rasterization",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
    ],
  });
  const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const canvas = gpu.featureStatus?.["2d_canvas"] || "";
  if (!/software|disabled/.test(canvas)) {
    await b.close();
    throw new Error("canvas não é por software: " + canvas);
  }
  return { b, info: { chrome: b.version(), canvas } };
}

// Relógio determinístico compatível tanto com página quanto com Worker (espera testeDoEditor.quadroPendente).
export const RELOGIO = `
window.F = { agora: 1000, fila: new Map(), esperas: new Map(), n: 0, quadros: 0 };
{
  performance.now = () => F.agora;
  const raf = window.requestAnimationFrame.bind(window);
  const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
  window.requestAnimationFrame = (f) => { F.fila.set(++F.n, f); return F.n; };
  window.cancelAnimationFrame = (n) => { F.fila.delete(n); };
  window.setTimeout = (f, ms = 0, ...a) => {
    if (!(ms >= 1000)) return st(f, ms, ...a);
    const id = 1e9 + ++F.n;
    F.esperas.set(id, [F.agora + ms, () => f(...a)]);
    return id;
  };
  window.clearTimeout = (id) => { if (!F.esperas.delete(id)) ct(id); };
  F.pintar = () => new Promise((ok) => raf(() => raf(ok)));
  F.esperar = async () => { while (window.testeDoEditor?.quadroPendente) await window.testeDoEditor.quadroPendente; };
  F.quadro = async (ms) => {
    F.agora += ms; F.quadros++;
    for (const [id, [quando, f]] of [...F.esperas]) if (quando <= F.agora && F.esperas.delete(id)) f();
    const l = [...F.fila.values()]; F.fila.clear();
    for (const f of l) f(F.agora);
    await F.esperar();
  };
  F.rodar = async (n = 1, ms = 1000 / 60) => {
    for (let i = 0; i < n; i++) await F.quadro(ms);
    await F.pintar();
  };
  // Avança o Testar com passo controlado (dt = 4000/60 ms, respeitando velocidade ou 4 passos/quadro em 1x)
  F.ate = async (passos, chegaram = 1e9, maxQ = 40, dt = 4000 / 60) => {
    const s = testeDoEditor.sim;
    for (let k = 0; k < maxQ && s.passos < passos && s.chegaram.length < chegaram; k++) {
      await F.quadro(dt);
    }
    await F.pintar();
    return [s.passos, s.chegaram.length, s.sairam.length];
  };
  // Avança exatamente 1 passo por quadro (dt = 1000/60 ms) até o passo alvo — útil para quedas em passo exato.
  F.ateExato = async (passos) => {
    const s = testeDoEditor.sim;
    while (s.passos < passos) await F.quadro(1000 / 60);
    await F.pintar();
    return [s.passos, s.chegaram.length, s.sairam.length];
  };
  let s = 123456789;
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
`;

export async function abrirPagina(b, srv, lado, { dpr = 1, query = "", relogio = true, esperarSonda = true } = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  const erros = [], console_ = [];
  if (relogio) await ctx.addInitScript(RELOGIO);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`.replaceAll(`${srv.origem}/${lado}/`, "")));
  await page.goto(`${srv.origem}/${lado}/index.html${query}`, { waitUntil: "load" });
  if (esperarSonda) await page.waitForFunction(() => window.v300, null, { polling: 50, timeout: 30000 });
  if (relogio) await page.evaluate(async () => { await document.fonts.ready; await F.rodar(2); });
  else await page.evaluate(async () => { await document.fonts.ready; });
  return { page, ctx, cdp: await ctx.newCDPSession(page), erros, console: console_ };
}

export const rodar = (page, n = 1, ms = 1000 / 60) => page.evaluate(([n, ms]) => F.rodar(n, ms), [n, ms]);

export async function abrirPista(page, pista) {
  await page.evaluate(async ([def, id]) => {
    v300.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
    await F.rodar(2);
  }, [definicao(pista), pista]);
}

export const mouse = (cdp, type, [x, y], buttons = 0) =>
  cdp.send("Input.dispatchMouseEvent", {
    type, x, y,
    button: type === "mouseMoved" && !buttons ? "none" : "left",
    buttons,
    clickCount: type === "mouseMoved" ? 0 : 1,
  });

export async function clicar({ page, cdp }, seletor) {
  const p = await page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) throw new Error("elemento não existe: " + s);
    e.scrollIntoView({ block: "nearest" });
    const r = e.getBoundingClientRect(), pt = [r.left + r.width / 2, r.top + r.height / 2];
    if (!r.width || !e.contains(document.elementFromPoint(...pt))) throw new Error("fora do alcance do mouse: " + s);
    return pt;
  }, seletor);
  await mouse(cdp, "mouseMoved", p);
  await mouse(cdp, "mousePressed", p, 1);
  await mouse(cdp, "mouseReleased", p);
}

const TECLAS = {
  e: ["KeyE", 69, 0, "e"],
  a: ["KeyA", 65, 2, ""],
  c: ["KeyC", 67, 2, ""],
  v: ["KeyV", 86, 2, ""],
  z: ["KeyZ", 90, 2, ""],
  y: ["KeyY", 89, 2, ""],
  "1": ["Digit1", 49, 0, "1"],
  "2": ["Digit2", 50, 0, "2"],
  "3": ["Digit3", 51, 0, "3"],
  "4": ["Digit4", 52, 0, "4"],
  ArrowRight: ["ArrowRight", 39, 0, ""],
  ArrowDown: ["ArrowDown", 40, 0, ""],
  ArrowLeft: ["ArrowLeft", 37, 0, ""],
  ArrowUp: ["ArrowUp", 38, 0, ""],
  Delete: ["Delete", 46, 0, ""],
};

export async function apertar({ page, cdp }, key, repetir = 0) {
  const [code, vk, modifiers, txt] = TECLAS[key];
  const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  const letra = txt ? { text: txt, unmodifiedText: txt } : {};
  const type = txt ? "keyDown" : "rawKeyDown";
  await cdp.send("Input.dispatchKeyEvent", { type, ...base, ...letra });
  for (let k = 0; k < repetir; k++) {
    await cdp.send("Input.dispatchKeyEvent", { type, ...base, ...letra, autoRepeat: true });
    if (k % 3 === 2) await rodar(page, 1);
  }
}

export async function soltarTecla({ page, cdp }, key) {
  const [code, vk, modifiers] = TECLAS[key];
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
  await rodar(page, 2);
}

export async function tecla(p, key) {
  await apertar(p, key);
  await soltarTecla(p, key);
}

export async function foto(p, nome, l) {
  const { page } = p;
  await rodar(page, 2, 200);
  const estado = await page.evaluate(async ([plantar, redesenhar]) => {
    const r = document.getElementById("ed-recados"), t = r.textContent;
    r.replaceChildren();
    const c = document.getElementById("ed-opcoes-lado");
    const bs = ["teste-barra", "ed-barra", "ed-lista"].map((id) => document.getElementById(id));
    if (redesenhar) {
      if (c) c.style.display = "none";
      for (const b of bs) b.style.visibility = "hidden";
      await F.pintar();
      if (c) c.style.display = "";
      for (const b of bs) b.style.visibility = "";
    }
    if (plantar && !document.getElementById("v300-px")) {
      const n = devicePixelRatio, d = document.createElement("canvas");
      d.id = "v300-px"; d.width = d.height = n;
      const g = d.getContext("2d"); g.fillStyle = "#f0f"; g.fillRect(0, 0, 1, 1);
      d.style.cssText = "position:fixed;left:640px;top:400px;width:1px;height:1px;image-rendering:pixelated;z-index:2147483647;pointer-events:none";
      document.body.append(d);
    }
    await F.pintar();
    let e = `${F.quadros}|${t}|`;
    if (!document.getElementById("ed-construcao").hidden) e += v300.estado();
    const s = window.testeDoEditor?.sim;
    if (s) {
      const hashFisica = s._assinaturaSonda || (await import("./fisica.js")).assinatura(s);
      const barreirasBatidas = (s.barreiras || []).reduce((acc, q) => acc + (q.batidas?.length || 0), 0);
      const barreirasCaidas = (s.barreiras || []).filter((q) => q.caiu).length;
      const noFreio = s.bolinhas.filter((b) => b.viva && b.noFreio).length;
      e += JSON.stringify([
        s.passos, s.tempo, s.largou, testeDoEditor.modo, testeDoEditor.pausado, testeDoEditor.velocidade,
        testeDoEditor.cam, s.bolinhas.length, s.chegaram.length, s.sairam.length,
        noFreio, barreirasBatidas, barreirasCaidas,
        document.getElementById("teste-barra").textContent,
        document.getElementById("teste-fim").textContent,
        hashFisica,
      ]);
    }
    return e;
  }, [!!p.plantar, !p.cru]);
  const png = await page.screenshot({ animations: "disabled" });
  l.push({ nome, png, sha: sha(png), estado: sha(estado), bruto: estado.length > 4e6 ? null : estado });
}
