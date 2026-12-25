// T188: servidor (cada lado sai de `git show`), sonda somente-leitura, relógio manual,
// emulação de toque real por CDP (Input.dispatchTouchEvent com hasTouch) e foto.
// Reaproveita a estrutura de bancada/i184/comum.mjs.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });

export const BASE = "d0b95eca";
export const CAND = process.env.CANDIDATA || "d9377623";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

export const TELAS = {
  "cel390-pe":      { rotulo: "390x844@3 pe",      width: 390,  height: 844,  dpr: 3, isMobile: true,  tecladoH: 460 },
  "cel390-deitada": { rotulo: "844x390@3 deitada", width: 844,  height: 390,  dpr: 3, isMobile: true,  tecladoH: 210 },
  "cel360-pe":      { rotulo: "360x740@2 pe",      width: 360,  height: 740,  dpr: 2, isMobile: true,  tecladoH: 400 },
  "cel360-deitada": { rotulo: "740x360@2 deitada", width: 740,  height: 360,  dpr: 2, isMobile: true,  tecladoH: 195 },
  "tab820-pe":      { rotulo: "820x1180@2 pe",     width: 820,  height: 1180, dpr: 2, isMobile: true,  tecladoH: 720 },
  "tab820-deitada": { rotulo: "1180x820@2 deitada",width: 1180, height: 820,  dpr: 2, isMobile: true,  tecladoH: 460 },
};

export const sha = (x) => createHash("sha256").update(x).digest("hex").slice(0, 16);

export function definicao(id) {
  if (id.startsWith("cima")) return null;
  const local = new URL(`../pistas-estresse/${id}.json`, import.meta.url);
  if (existsSync(local)) return JSON.parse(readFileSync(local, "utf8"));
  return JSON.parse(git("show", `origin/aud/i184:bancada/pistas-estresse/${id}.json`).toString("utf8"));
}

// Sonda somente-leitura + helpers de enquadramento idênticos nos dois lados (V e C).
const SONDA = `
{
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const mira = (b, zoom) => {
    const c = infoDe(b.id).caixa, r = tela.getBoundingClientRect(), a = areaLivre();
    cam.zoom = zoom;
    const cxOff = ((a.x1 + a.x2) / 2 - r.width / 2) / cam.zoom;
    const cyOff = ((a.y1 + a.y2) / 2 - r.height / 2) / cam.zoom;
    cam.x = (c.x1 + c.x2) / 2 - cxOff;
    cam.y = (c.y1 + c.y2) / 2 - cyOff;
  };
  const CHAVES = ["nome","tema","modo","jogo","paredes","ladoDasParedes","blocoDaParede","blocoDoPiso","blocoDoPoste","blocoDoObstaculo","postes","zonas","pisos","obstaculos","turbos","rotores","canhoes","funis","bumpers","caixas","arco","blocos","caminho","portais","saidasDePortal","botoes","portas","largada","porteira","vistaDaLargada","chegada","chegadaAtras","paredesTiradas","caixa","limites"];
  const plano = (k, v) => k === "ateAsParedes2" ? undefined : bruto(k, v);
  const bruto = (k, v) => (v instanceof Map || v instanceof Set ? [...v] : Object.is(v, -0) ? "-0" : v);
  const resumo = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(16) + (b >>> 0).toString(16) + ":" + s.length; };
  window.i160 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    verTudo() { marcados = new Set(); mostrarPainel(); verTudo(); },
    escolher(k, n, zoom = 0.45) { const l = livres(), b = l[Math.floor((l.length * (k + 1)) / (n + 1))]; marcados = new Set([b.id]); mostrarPainel(); mira(b, zoom); return b.id; },
    mirarLivre(k, n, zoom = 0.35) { const l = livres(), b = l[Math.floor((l.length * (k + 1)) / (n + 1))]; marcados = new Set(); mostrarPainel(); mira(b, zoom); return b.id; },
    mirarBloco(id, zoom = 0.35) { const b = blocoPorId(id); if (!b) return false; mira(b, zoom); return true; },
    mirarPonto(wx, wy, zoom = 0.28) {
      const r = tela.getBoundingClientRect(), a = areaLivre();
      cam.zoom = zoom;
      cam.x = wx - ((a.x1 + a.x2) / 2 - r.width / 2) / cam.zoom;
      cam.y = wy - ((a.y1 + a.y2) / 2 - r.height / 2) / cam.zoom;
    },
    grupo(k, n, quantas, zoom) { const l = livres(), i = Math.floor((l.length * (k + 1)) / (n + 1)), g = l.slice(i, i + quantas); marcados = new Set(g.map((b) => b.id)); mostrarPainel(); mira(g[0], zoom); return g[0].id; },
    soltarEscolha() { marcados = new Set(); mostrarPainel(); },
    marcados: () => [...marcados],
    areaLivre() {
      const r = tela.getBoundingClientRect(), a = areaLivre();
      return { x1: a.x1 + r.left, y1: a.y1 + r.top, x2: a.x2 + r.left, y2: a.y2 + r.top };
    },
    pegavel(id) {
      const c = infoDe(id)?.caixa; if (!c) return null;
      const r = tela.getBoundingClientRect(), a = areaLivre(), n = 24;
      let melhor = null;
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
        const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n;
        if (blocoEm(x, y) !== id) continue;
        const [sx, sy] = paraTela(x, y);
        if (sx < a.x1 + 6 || sx > a.x2 - 6 || sy < a.y1 + 6 || sy > a.y2 - 6) continue;
        if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy)) continue;
        if (document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
        const d = (i - n / 2) ** 2 + (j - n / 2) ** 2;
        if (!melhor || d < melhor[0]) melhor = [d, sx + r.left, sy + r.top];
      }
      return melhor && melhor.slice(1);
    },
    pontoVazio() {
      const r = tela.getBoundingClientRect(), a = areaLivre();
      const padX = Math.min(18, (a.x2 - a.x1) * 0.1), padY = Math.min(10, (a.y2 - a.y1) * 0.1);
      for (let gx = 1; gx <= 9; gx++) for (let gy = 1; gy <= 7; gy++) {
        const sx = a.x1 + padX + ((a.x2 - a.x1 - padX * 2) * gx) / 10;
        const sy = a.y1 + padY + ((a.y2 - a.y1 - padY * 2) * gy) / 8;
        if (document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
        const [wx, wy] = paraMundo(sx, sy);
        if (blocoEm(wx, wy) !== null) continue;
        if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy)) continue;
        return [sx + r.left, sy + r.top];
      }
      return null;
    },
    retanguloGrupo() {
      const l = livres();
      const b0 = l[Math.floor(l.length / 3)];
      const c0 = infoDe(b0.id).caixa;
      const mx0 = (c0.x1 + c0.x2) / 2, my0 = (c0.y1 + c0.y2) / 2;
      const perto = l.filter((b) => b.id !== b0.id).sort((a, b) => {
        const ca = infoDe(a.id).caixa, cb = infoDe(b.id).caixa;
        return Math.hypot((ca.x1 + ca.x2) / 2 - mx0, (ca.y1 + ca.y2) / 2 - my0) - Math.hypot((cb.x1 + cb.x2) / 2 - mx0, (cb.y1 + cb.y2) / 2 - my0);
      })[0];
      const c1 = infoDe(perto.id).caixa;
      const x1 = Math.min(c0.x1, c1.x1), y1 = Math.min(c0.y1, c1.y1), x2 = Math.max(c0.x2, c1.x2), y2 = Math.max(c0.y2, c1.y2);
      const r = tela.getBoundingClientRect(), a = areaLivre();
      const aw = Math.max(80, a.x2 - a.x1 - 24), ah = Math.max(40, a.y2 - a.y1 - 16);
      cam.zoom = Math.max(0.03, Math.min(0.25, aw / (x2 - x1 + 400), ah / (y2 - y1 + 400)));
      const cyOff = ((a.y1 + a.y2) / 2 - r.height / 2) / cam.zoom;
      const cxOff = ((a.x1 + a.x2) / 2 - r.width / 2) / cam.zoom;
      cam.x = (x1 + x2) / 2 - cxOff; cam.y = (y1 + y2) / 2 - cyOff;
      const [sx1, sy1] = paraTela(x1 - 20, y1 - 20), [sx2, sy2] = paraTela(x2 + 20, y2 + 20);
      const clampX = (v) => Math.max(a.x1 + 6, Math.min(a.x2 - 6, v));
      const clampY = (v) => Math.max(a.y1 + 6, Math.min(a.y2 - 6, v));
      return {
        ids: [b0.id, perto.id],
        de: [clampX(sx1) + r.left, clampY(sy1) + r.top],
        para: [clampX(sx2) + r.left, clampY(sy2) + r.top],
      };
    },
    alcas() {
      const r = tela.getBoundingClientRect();
      return alcasAgora().map((a) => {
        const [sx, sy] = paraTela(...a.p);
        return { tipo: a.tipo, param: a.param || null, bloco: a.bloco, mundo: a.p, tela: [sx + r.left, sy + r.top] };
      });
    },
    blocoPorTipo(tipo) { const b = rascunho.blocos.find((x) => x.tipo === tipo); return b ? b.id : null; },
    cam: () => [cam.x, cam.y, cam.zoom],
    setCam: (x, y, z) => { cam.x = x; cam.y = y; cam.zoom = z; },
    dedosEPinca: () => ({
      dedos: dedos.size,
      pinca: !!pinca,
      arraste: arraste ? { tipo: arraste.tipo, moveu: !!arraste.moveu, ids: (arraste.ids || []).length } : null,
      ehCelular: ehCelular(),
      montagemPendente: !!montagemPendente,
      emGesto: !!emGesto,
      grupoNoToque: !!grupoNoToque,
    }),
    arraste: () => arraste && { tipo: arraste.tipo, ids: (arraste.ids || []).length, moveu: !!arraste.moveu },
    lugar: (id) => { const b = blocoPorId(id); return b ? [b.x, b.y, b.params.giro] : null; },
    paramsDe: (id) => { const b = blocoPorId(id); return b ? JSON.parse(JSON.stringify(b.params)) : null; },
    marcar(id) { marcados = new Set([id]); mostrarPainel(); },
    quantas: () => rascunho.blocos.length,
    historico: () => [historico.length, refeitos.length],
    podeTestar: () => podeTestar(analise),
    erros: () => analise.erros.map((e) => e.texto),
    setas: () => setas.length,
    pontoBandeira() {
      rascunho.checkpoints = [];
      const f = rascunho.blocos.find((b) => b.tipo.startsWith("final")), l = f ? infoDe(f.id).caixa : null;
      const dist = (b) => { const c = infoDe(b.id).caixa; return Math.hypot(c.x1 - l.x1, c.y1 - l.y1); };
      const ordem = rascunho.blocos.filter((b) => !/^(comeco|final)/.test(b.tipo) && infoDe(b.id)).sort((a, b) => dist(a) - dist(b));
      const r = tela.getBoundingClientRect(), a = areaLivre();
      for (const b of ordem) {
        const q = pontoDaBandeiraNaPeca(b.id);
        if (!q || pecaComChaoEm(...q) === null) continue;
        cam.zoom = 0.25;
        const cyOff = ((a.y1 + a.y2) / 2 - r.height / 2) / cam.zoom;
        const cxOff = ((a.x1 + a.x2) / 2 - r.width / 2) / cam.zoom;
        cam.x = q[0] - cxOff; cam.y = q[1] - cyOff;
        const [sx, sy] = paraTela(...q);
        if (sx >= a.x1 + 8 && sx <= a.x2 - 8 && sy >= a.y1 + 8 && sy <= a.y2 - 8) {
          return { id: b.id, tipo: b.tipo, tela: [sx + r.left, sy + r.top] };
        }
      }
      return null;
    },
    checkpoints: () => checkpointsNoMundo(),
    semBandeira() { rascunho.checkpoints = []; },
    conteudo() { return JSON.stringify([rascunho.nome, rascunho.autor, rascunho.tema, rascunho.blocos.map(({ id, ...b }) => b)]); },
    pista(semVersao) { const p = analise.pista; return resumo(JSON.stringify([CHAVES.map((k) => (semVersao && k === "jogo" ? 0 : p[k])), analise.ok, analise.ligacoes, analise.cruzados], plano)); },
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
        i160.pista(),
        dedos.size, !!pinca, arraste ? [arraste.tipo, !!arraste.moveu] : null,
        !!grupoNoToque, ehCelular(), innerWidth, innerHeight,
      ]);
    },
  };
}
`;

export const MUTANTES = {
  // ME: desloca 10 px no arrasto de peça no editor
  ME: ["editor.js", "dx = naGrade(o.x + dx) - o.x; dy = naGrade(o.y + dy) - o.y;", "dx = naGrade(o.x + dx + 10) - o.x; dy = naGrade(o.y + dy) - o.y;"],
  // MT: turbo 1% mais forte na física
  MT: ["fisica.js", "const kt = t.forca * b.massa * PASSO;", "const kt = t.forca * 1.01 * b.massa * PASSO;"],
  // MN: corrompe o nome confirmado no Gerar código (teclado virtual)
  MN: ["externo.js", `const limpo = (v) => v.replace(/\\s+/g, " ").trim();`, `const limpo = (v) => v.replace(/\\s+/g, " ").trim() + "!";`],
};

function lerLado(ref, mutantes = [], sonda = true) {
  const m = new Map();
  for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", ref).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js")) {
      let t = corpo.toString("utf8");
      for (const k of mutantes) {
        const [arq, de, para] = MUTANTES[k];
        if (arq !== nome) continue;
        assert.equal(t.split(de).length, 2, `linha do mutante ${k} não encontrada unicamente em ${nome}`);
        t = t.replace(de, para);
      }
      if (nome === "editor.js" && sonda) t += SONDA;
      corpo = Buffer.from(t);
    }
    m.set(nome, corpo);
  }
  return m;
}

export async function servir(lados, mutantesM = ["ME", "MT"]) {
  const arvores = {}, pedidos = [];
  const de = {
    V: () => lerLado(BASE),
    V2: () => arvores.V,
    C: () => lerLado(CAND),
    X: () => arvores.C,
    G: () => arvores.C,
    M: () => lerLado(CAND, mutantesM),
  };
  for (const l of lados) arvores[l] = de[l]();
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
  return { origem: `http://127.0.0.1:${s.address().port}`, pedidos, fechar: () => { s.closeAllConnections(); s.close(); } };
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
  for (const c of ["/usr/bin/chromium", "/home/raiomarco/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome"]) if (existsSync(c)) return c;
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
  if (!/software|disabled/.test(canvas)) { await b.close(); throw new Error("canvas não é por software: " + canvas); }
  return { b, info: { chrome: b.version(), canvas } };
}

// Relógio determinístico + controle de visibilityState/visibilitychange + semente fixa.
const ANTES = `
window.F = { agora: 1000, fila: new Map(), esperas: new Map(), n: 0, quadros: 0, _vis: "visible" };
{
  performance.now = () => F.agora;
  const raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
  window.requestAnimationFrame = (f) => { F.fila.set(++F.n, f); return F.n; };
  window.cancelAnimationFrame = (n) => { F.fila.delete(n); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!(ms >= 1000)) return st(f, ms, ...a); const id = 1e9 + ++F.n; F.esperas.set(id, [F.agora + ms, () => f(...a)]); return id; };
  window.clearTimeout = (id) => { if (!F.esperas.delete(id)) ct(id); };
  F.pintar = () => new Promise((ok) => raf(() => raf(ok)));
  F.quadro = (ms) => { F.agora += ms; F.quadros++; for (const [id, [quando, f]] of [...F.esperas]) if (quando <= F.agora && F.esperas.delete(id)) f(); const l = [...F.fila.values()]; F.fila.clear(); for (const f of l) f(F.agora); };
  F.rodar = async (n = 1, ms = 1000 / 60) => { for (let i = 0; i < n; i++) F.quadro(ms); await F.pintar(); };
  F.ate = async (passos, chegaram = 1e9) => { const s = testeDoEditor.sim; for (let k = 0; k < 40 && s.passos < passos && s.chegaram.length < chegaram; k++) F.quadro(4000 / 60); await F.pintar(); return [s.passos, s.chegaram.length, s.sairam.length]; };
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => F._vis });
  Object.defineProperty(document, "hidden", { configurable: true, get: () => F._vis !== "visible" });
  F.setVis = (estado) => {
    F._vis = estado;
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event(estado === "hidden" ? "blur" : "focus"));
  };
  let s = 123456789;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
`;

export async function abrirPagina(b, srv, lado, telaCfg, { relogioReal = false } = {}) {
  const ctx = await b.newContext({
    viewport: { width: telaCfg.width, height: telaCfg.height },
    deviceScaleFactor: telaCfg.dpr,
    hasTouch: true,
    isMobile: telaCfg.isMobile,
  });
  const erros = [], console_ = [];
  if (!relogioReal) await ctx.addInitScript(ANTES);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`.replaceAll(`${srv.origem}/${lado}/`, "")));
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => window.i160, null, { polling: 50 });
  if (!relogioReal) await page.evaluate(async () => { await document.fonts.ready; await F.rodar(2); });
  else await page.evaluate(async () => { await document.fonts.ready; });
  const cdp = await ctx.newCDPSession(page);
  return { page, ctx, cdp, erros, console: console_, telaCfg };
}

export const rodar = (page, n = 1, ms = 1000 / 60) => page.evaluate(([n, ms]) => F.rodar(n, ms), [n, ms]);

export const abrirPista = async (page, pista) => {
  await page.evaluate(async ([def, id]) => {
    i160.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
    await F.rodar(2);
  }, [definicao(pista), pista]);
};

export async function gerarCodigoPista(page, pista) {
  return page.evaluate(async ([def, id]) => {
    const [{ PISTAS_OFICIAIS }, { codificar }] = await Promise.all([import("./blocos.js"), import("./codigo.js")]);
    const p = def || PISTAS_OFICIAIS[id];
    return codificar(p, p.autor || "Bancada");
  }, [definicao(pista), pista]);
}

// ---------- Emulação de toque real pelo CDP (Input.dispatchTouchEvent) ----------
const normPt = ({ x, y, id = 1 }) => ({
  x: Math.round(x * 10) / 10,
  y: Math.round(y * 10) / 10,
  id,
  radiusX: 8,
  radiusY: 8,
  force: 1,
});

export const toque = (cdp, type, pontos) =>
  cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pontos.map(normPt) });

export async function pontoElemento(page, seletor) {
  return page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) throw new Error("elemento não encontrado: " + s);
    e.scrollIntoView({ block: "nearest", inline: "nearest" });
    const r = e.getBoundingClientRect();
    const p = [r.left + r.width / 2, r.top + r.height / 2];
    const hit = document.elementFromPoint(p[0], p[1]);
    if (!r.width || !r.height || !hit || !e.contains(hit)) {
      throw new Error(`fora do alcance do toque: ${s} rect=${JSON.stringify([r.left, r.top, r.width, r.height])} hit=${hit?.tagName}#${hit?.id}.${hit?.className}`);
    }
    return p;
  }, seletor);
}

export async function tocarPonto({ page, cdp }, [x, y], id = 1) {
  await toque(cdp, "touchStart", [{ x, y, id }]);
  await rodar(page, 1);
  await toque(cdp, "touchEnd", [{ x, y, id }]);
  await rodar(page, 2);
}

export async function tocar(p, seletor, id = 1) {
  const pt = await pontoElemento(p.page, seletor);
  await tocarPonto(p, pt, id);
  return pt;
}

export async function toqueDuplo(p, [x, y]) {
  await toque(p.cdp, "touchStart", [{ x, y, id: 1 }]);
  await rodar(p.page, 1);
  await toque(p.cdp, "touchEnd", [{ x, y, id: 1 }]);
  await rodar(p.page, 2);
  await toque(p.cdp, "touchStart", [{ x, y, id: 2 }]);
  await rodar(p.page, 1);
  await toque(p.cdp, "touchEnd", [{ x, y, id: 2 }]);
  await rodar(p.page, 2);
}

export async function toqueLongo(p, [x, y]) {
  await toque(p.cdp, "touchStart", [{ x, y, id: 1 }]);
  await rodar(p.page, 36); // ~600 ms segurando parado
  await p.page.evaluate(([x, y]) => {
    const el = document.elementFromPoint(x, y) || document.body;
    const ev = new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 2 });
    window.__t188CtxCancelado = !el.dispatchEvent(ev);
  }, [x, y]);
  await toque(p.cdp, "touchEnd", [{ x, y, id: 1 }]);
  await rodar(p.page, 2);
  return p.page.evaluate(() => !!window.__t188CtxCancelado);
}

export async function arrastarDedo(p, de, para, passos = 6, { soltar = true, id = 1 } = {}) {
  const { page, cdp } = p;
  await toque(cdp, "touchStart", [{ x: de[0], y: de[1], id }]);
  await rodar(page, 1);
  for (let k = 1; k <= passos; k++) {
    const x = de[0] + ((para[0] - de[0]) * k) / passos;
    const y = de[1] + ((para[1] - de[1]) * k) / passos;
    await toque(cdp, "touchMove", [{ x, y, id }]);
    await rodar(page, 1);
  }
  if (soltar) {
    await toque(cdp, "touchEnd", [{ x: para[0], y: para[1], id }]);
    await rodar(page, 2);
  }
}

export async function esconderAba(p, ms = 5000) {
  await p.page.evaluate((ms) => { F.setVis("hidden"); F.agora += ms; }, ms);
  try { await p.cdp.send("Page.setWebLifecycleState", { state: "frozen" }); } catch {}
}

export async function mostrarAba(p) {
  try { await p.cdp.send("Page.setWebLifecycleState", { state: "active" }); } catch {}
  await p.page.evaluate(() => F.setVis("visible"));
  await rodar(p.page, 2);
}

// Foto: 2 quadros com salto de 200 ms (entra camada pronta da pista), redesenha barras/overlays
// (a menos que manterFoco=true, para não perder o foco do campo de texto do teclado virtual).
// No lado X, planta exatamente 1 pixel físico no centro da viewport atual.
export async function foto(p, nome, l, { manterFoco = false } = {}) {
  const { page } = p;
  await rodar(page, 2, 200);
  // Espera real curta para encerrar o fade nativo do tap-highlight do Chromium (isMobile/hasTouch),
  // que corre em tempo de parede no compositor fora do relógio falso F.
  await new Promise((ok) => setTimeout(ok, 320));
  const res = await page.evaluate(async ([plantar, redesenhar, manterFoco]) => {
    const r = document.getElementById("ed-recados"), t = r.textContent; r.replaceChildren();
    const c = document.getElementById("ed-opcoes-lado");
    const bs = ["teste-barra", "ed-barra", "ed-lista"].map((id) => document.getElementById(id));
    if (redesenhar && !manterFoco) {
      if (c) c.style.display = "none";
      for (const b of bs) b.style.visibility = "hidden";
      await F.pintar();
      if (c) c.style.display = "";
      for (const b of bs) b.style.visibility = "";
    }
    const pxX = Math.floor(innerWidth / 2), pxY = Math.floor(innerHeight / 2), n = devicePixelRatio;
    if (plantar) {
      let d = document.getElementById("i160-px");
      if (!d) {
        d = document.createElement("canvas");
        d.id = "i160-px";
        document.body.append(d);
      }
      d.width = d.height = n;
      const g = d.getContext("2d");
      g.clearRect(0, 0, n, n);
      g.fillStyle = "#f0f";
      g.fillRect(0, 0, 1, 1);
      d.style.cssText = `position:fixed;left:${pxX}px;top:${pxY}px;width:1px;height:1px;image-rendering:pixelated;z-index:2147483647;pointer-events:none`;
    }
    await F.pintar();
    let e = `${F.quadros}|${t}|${document.visibilityState}|${innerWidth}x${innerHeight}|`;
    if (!document.getElementById("ed-construcao").hidden) e += i160.estado();
    else e += JSON.stringify([document.querySelector(".ext-campo")?.value || "", document.querySelector(".ext-erro")?.textContent || ""]);
    if (!document.getElementById("nomes-externo").hidden) e += "|N:" + JSON.stringify([document.getElementById("nomes-pista").value, document.getElementById("nomes-autor").value, document.getElementById("nomes-erro").textContent, document.getElementById("nomes-ok").disabled]);
    if (!document.getElementById("codigo-externo").hidden) e += "|K:" + JSON.stringify([document.getElementById("codigo-texto").value, document.getElementById("codigo-info").textContent]);
    const s = window.testeDoEditor?.sim;
    if (s) e += "|T:" + JSON.stringify([s.passos, s.tempo, s.largou, testeDoEditor.modo, testeDoEditor.pausado, testeDoEditor.cam, s.bolinhas.length, s.chegaram.length, s.sairam.length, document.getElementById("teste-barra").textContent, (await import("./fisica.js")).assinatura(s)]);
    return { e, px: [pxX, pxY, n] };
  }, [!!p.plantar, !p.cru, !!manterFoco]);
  const png = await page.screenshot({ animations: "disabled" });
  l.push({ nome, png, sha: sha(png), estado: sha(res.e), px: res.px, bruto: res.e.length > 4e6 ? null : res.e });
}
