// G194: infraestrutura de prova de imagem acelerada por GPU (Metal / macOS headless=new).
// Baseada em bancada/i184/comum.mjs, com confirmação obrigatória de aceleração 2D pelo CDP.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO = fileURLToPath(new URL("../../", import.meta.url));
export const git = (...a) => execFileSync("git", a, { cwd: REPO, maxBuffer: 1 << 28 });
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

export const sha = (x) => createHash("sha256").update(x).digest("hex").slice(0, 16);

const ler = (u) => JSON.parse(readFileSync(new URL(u, import.meta.url), "utf8"));
export const definicao = (id) => (
  id === "cima4-corte" ? ler("../i184/cima4-corte.json")
    : id.startsWith("cima") ? null
      : ler(`../pistas-estresse/${id}.json`)
);

export function verificarEnergia() {
  if (process.platform !== "darwin") return { fonte: "nao-macos" };
  const out = execFileSync("pmset", ["-g", "batt"], { encoding: "utf8" });
  const ac = out.includes("'AC Power'");
  if (!ac) {
    throw new Error("BATERIA_DESCONECTADA: " + out.trim().replace(/\s+/g, " "));
  }
  return { fonte: "AC Power", linha: out.split("\n")[1]?.trim() || "" };
}

// Sonda idêntica à I184: só lê (e escolhe peça, câmera e bandeira pelas funções do próprio editor).
const SONDA = `
{
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const mira = (b, zoom) => { const c = infoDe(b.id).caixa; cam.zoom = zoom; cam.x = (c.x1 + c.x2) / 2; cam.y = (c.y1 + c.y2) / 2; };
  const CHAVES = ["nome","tema","modo","jogo","paredes","ladoDasParedes","blocoDaParede","blocoDoPiso","blocoDoPoste","blocoDoObstaculo","postes","zonas","pisos","obstaculos","turbos","rotores","canhoes","funis","bumpers","caixas","arco","blocos","caminho","portais","saidasDePortal","botoes","portas","largada","porteira","vistaDaLargada","chegada","chegadaAtras","paredesTiradas","caixa","limites"];
  const plano = (k, v) => k === "ateAsParedes2" ? undefined : bruto(k, v), bruto = (k, v) => (v instanceof Map || v instanceof Set ? [...v] : Object.is(v, -0) ? "-0" : v);
  const resumo = (s) => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return (a >>> 0).toString(16) + (b >>> 0).toString(16) + ":" + s.length; };
  window.i160 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    verTudo() { marcados = new Set(); mostrarPainel(); verTudo(); },
    escolher(k, n, zoom = 0.45) { const l = livres(), b = l[Math.floor((l.length * (k + 1)) / (n + 1))]; marcados = new Set([b.id]); mostrarPainel(); mira(b, zoom); return b.id; },
    grupo(k, n, quantas, zoom) { const l = livres(), i = Math.floor((l.length * (k + 1)) / (n + 1)), g = l.slice(i, i + quantas); marcados = new Set(g.map((b) => b.id)); mostrarPainel(); mira(g[0], zoom); return g[0].id; },
    soltarEscolha() { marcados = new Set(); mostrarPainel(); },
    pegavel(id) { const c = infoDe(id).caixa, r = tela.getBoundingClientRect(), n = 24; let melhor = null;
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) { const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n; if (blocoEm(x, y) !== id) continue; const [sx, sy] = paraTela(x, y);
        if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy) || document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
        const d = (i - n / 2) ** 2 + (j - n / 2) ** 2; if (!melhor || d < melhor[0]) melhor = [d, sx + r.left, sy + r.top]; }
      return melhor && melhor.slice(1); },
    arraste: () => arraste && { tipo: arraste.tipo, ids: (arraste.ids || []).length, moveu: !!arraste.moveu },
    lugar: (id) => { const b = blocoPorId(id); return [b.x, b.y, b.params.giro]; },
    canhaoEVizinha() { const l = livres(), cs = l.filter((b) => b.tipo === "canhao"); if (!cs.length) return null; const m = (b) => { const c = infoDe(b.id).caixa; return [(c.x1 + c.x2) / 2, (c.y1 + c.y2) / 2]; }, c = cs[cs.length >> 1], [x, y] = analise.pista.canhoes.find((q) => q.bloco === c.id).de; const v = l.filter((b) => b !== c).sort((a, b) => Math.hypot(m(a)[0] - x, m(a)[1] - y) - Math.hypot(m(b)[0] - x, m(b)[1] - y))[0]; return { canhao: c.id, vizinha: v.id, tipo: v.tipo, de: [x, y] }; },
    marcar(id) { marcados = new Set([id]); mostrarPainel(); },
    quantas: () => rascunho.blocos.length, historico: () => [historico.length, refeitos.length], podeTestar: () => podeTestar(analise), erros: () => analise.erros.map((e) => e.texto), setas: () => setas.length,
    bandeira() { rascunho.checkpoints = []; const f = rascunho.blocos.find((b) => b.tipo.startsWith("final")), l = f ? infoDe(f.id).caixa : null, d = (b) => { const c = infoDe(b.id).caixa; return Math.hypot(c.x1 - l.x1, c.y1 - l.y1); };
      const ordem = rascunho.blocos.filter((b) => !/^(comeco|final)/.test(b.tipo) && infoDe(b.id)).sort((a, b) => d(a) - d(b));
      for (const b of ordem) { const q = pontoDaBandeiraNaPeca(b.id); if (!q || pecaComChaoEm(...q) === null) continue; mira(b, 0.3); soltarBandeira(...paraTela(...q)); if (checkpointsNoMundo().length) return [b.id, b.tipo]; }
      return null; },
    semBandeira() { rascunho.checkpoints = []; },
    conteudo() { return JSON.stringify([rascunho.nome, rascunho.autor, rascunho.tema, rascunho.blocos.map(({ id, ...b }) => b)]); },
    pista(semVersao) { const p = analise.pista; return resumo(JSON.stringify([CHAVES.map((k) => (semVersao && k === "jogo" ? 0 : p[k])), analise.ok, analise.ligacoes, analise.cruzados], plano)); },
    crua: () => analise.pista, partes: () => Object.fromEntries(CHAVES.map((k) => [k, JSON.stringify(analise.pista[k], bruto) ?? "nada"])),
    estado() { return JSON.stringify([rascunho.nome, rascunho.tema, rascunho.blocos, rascunho.checkpoints, historico.length, refeitos.length, analise.erros.map((e) => e.texto), analise.avisos.map((e) => e.texto), document.getElementById("ed-situacao").textContent, [cam.x, cam.y, cam.zoom], [...marcados], document.getElementById("ed-setas").checked, resumo(JSON.stringify(setas, plano)), i160.pista()]); },
  };
}
`;

// Controles / mutantes:
// - K_TEX: cor base da textura do chão 1 nível mais clara (+1 no canal R, 0..255) em desenho.js
// - K_TERRENO: cor terreno do tema 1 nível mais clara (+1 no canal R) também no 2D/editor (para controle em 2D/editor se necessário)
const MUTANTES = {
  E: ["editor.js", `anotarMudanca(); pendente = "seta"; }`, `anotarMudanca(); }`],
  T: ["fisica.js", "const kt = t.forca * b.massa * PASSO;", "const kt = t.forca * 1.01 * b.massa * PASSO;"],
  K_TEX: [
    "desenho.js",
    "g.fillStyle = t.terreno; g.fillRect(0, 0, T, T);",
    `g.fillStyle = ((h) => { const n = parseInt(h.slice(1), 16); return \`rgb(\${Math.min(255, ((n >> 16) & 255) + 1)},\${(n >> 8) & 255},\${n & 255})\`; })(t.terreno); g.fillRect(0, 0, T, T);`,
  ],
};

const cacheArvore = new Map();
export function lerLado(ref, mutantes = [], sonda = true) {
  const chave = `${ref}|${mutantes.join(",")}|${sonda ? 1 : 0}`;
  if (cacheArvore.has(chave)) return cacheArvore.get(chave);
  const m = new Map();
  for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", ref).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js")) {
      let t = corpo.toString("utf8");
      for (const k of mutantes) {
        const [arq, de, para] = MUTANTES[k];
        if (arq !== nome) continue;
        assert.equal(t.split(de).length, 2, `linha do mutante ${k} em ${ref}:${nome}`);
        t = t.replace(de, para);
      }
      if (nome === "editor.js" && sonda) t += SONDA;
      corpo = Buffer.from(t);
    }
    m.set(nome, corpo);
  }
  cacheArvore.set(chave, m);
  return m;
}

// ladosSpec: array de nomes padrão ("V","C","X","K_TEX") OU mapa { rotulo: { ref, mutantes } }
export async function servir(ladosSpec) {
  const arvores = {};
  const pedidos = [];
  if (Array.isArray(ladosSpec)) {
    const mapa = {
      V: () => lerLado(BASE),
      C: () => lerLado(CAND),
      X: () => lerLado(CAND),
      K: () => lerLado(CAND, ["K_TEX"]),
      KV: () => lerLado(BASE, ["K_TEX"]),
      M: () => lerLado(CAND, ["E", "T"]),
    };
    for (const l of ladosSpec) {
      if (!mapa[l]) throw new Error("lado desconhecido: " + l);
      arvores[l] = mapa[l]();
    }
  } else {
    for (const [rotulo, { ref, mutantes = [], sonda = true }] of Object.entries(ladosSpec)) {
      arvores[rotulo] = lerLado(ref, mutantes, sonda);
    }
  }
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
  const h = homedir();
  const c = join(h, ".npm/_npx/53b5ca06f5b71ebd/node_modules/playwright-core/index.mjs");
  if (existsSync(c)) return c;
  throw new Error("playwright-core não encontrado; defina PLAYWRIGHT_CORE");
}

export function resolverChromeNormal() {
  if (process.env.CHROME_GPU && existsSync(process.env.CHROME_GPU)) return process.env.CHROME_GPU;
  const h = homedir();
  const cacheDir = join(h, "Library/Caches/ms-playwright");
  if (existsSync(cacheDir)) {
    const dirs = readdirSync(cacheDir)
      .filter((d) => /^chromium-\d+$/.test(d))
      .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
    for (const d of dirs) {
      const p = join(cacheDir, d, "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing");
      if (existsSync(p)) return p;
    }
  }
  const sys = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
  if (existsSync(sys)) return sys;
  throw new Error("Chrome normal não encontrado para --headless=new + Metal; defina CHROME_GPU");
}

let playwrightMod = null;
export async function chromeGPU() {
  verificarEnergia();
  if (!playwrightMod) playwrightMod = await import(pathToFileURL(resolverPlaywright()).href);
  const { chromium } = playwrightMod;
  const executablePath = resolverChromeNormal();
  const b = await chromium.launch({
    headless: true,
    executablePath,
    ignoreDefaultArgs: ["--enable-unsafe-swiftshader", "--headless"],
    args: [
      "--headless=new",
      "--use-angle=metal",
      "--use-gl=angle",
      "--enable-gpu-rasterization",
      "--ignore-gpu-blocklist",
      "--mute-audio",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
    ],
  });
  try {
    const cdp = await b.newBrowserCDPSession();
    const sys = await cdp.send("SystemInfo.getInfo");
    const ver = await cdp.send("Browser.getVersion");
    const fs = sys.gpu?.featureStatus || {};
    const aux = sys.gpu?.auxAttributes || {};
    const canvas = fs["2d_canvas"] || "";
    const compositing = fs["gpu_compositing"] || "";
    const glRenderer = aux.glRenderer || "";
    const softwareRendering = !!aux.softwareRendering;
    const okCanvas = canvas === "enabled" || canvas === "enabled_on" || canvas === "enabled_force";
    const okComp = compositing === "enabled" || compositing === "enabled_on" || compositing === "enabled_force";
    const okMetal = /Metal/i.test(glRenderer) && !/SwiftShader|Software/i.test(glRenderer);
    if (!okCanvas || !okComp || !okMetal || softwareRendering) {
      throw new Error(`SEM_ACELERACAO_GPU: 2d_canvas=${canvas} gpu_compositing=${compositing} glRenderer=${glRenderer} softwareRendering=${softwareRendering}`);
    }
    const info = {
      product: ver.product,
      executable: executablePath.split("/").slice(-4).join("/"),
      canvas,
      gpu_compositing: compositing,
      rasterization: fs.rasterization || "",
      skia_graphite: fs.skia_graphite || "",
      webgl: fs.webgl || "",
      glRenderer,
      glVendor: aux.glVendor || "",
      driverVendor: sys.gpu?.devices?.[0]?.driverVendor || "",
      driverVersion: sys.gpu?.devices?.[0]?.driverVersion || "",
      inProcessGpu: !!aux.inProcessGpu,
    };
    return { b, info };
  } catch (e) {
    await b.close().catch(() => {});
    throw e;
  }
}

const ANTES = `
window.F = { agora: 1000, fila: new Map(), esperas: new Map(), n: 0, quadros: 0 };
{ performance.now = () => F.agora;
  const raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
  window.requestAnimationFrame = (f) => { F.fila.set(++F.n, f); return F.n; };
  window.cancelAnimationFrame = (n) => { F.fila.delete(n); };
  window.setTimeout = (f, ms = 0, ...a) => { if (!(ms >= 1000)) return st(f, ms, ...a); const id = 1e9 + ++F.n; F.esperas.set(id, [F.agora + ms, () => f(...a)]); return id; };
  window.clearTimeout = (id) => { if (!F.esperas.delete(id)) ct(id); };
  F.pintar = () => new Promise((ok) => raf(() => raf(ok)));
  F.quadro = (ms) => { F.agora += ms; F.quadros++; for (const [id, [quando, f]] of [...F.esperas]) if (quando <= F.agora && F.esperas.delete(id)) f(); const l = [...F.fila.values()]; F.fila.clear(); for (const f of l) f(F.agora); };
  F.rodar = async (n = 1, ms = 1000 / 60) => { for (let i = 0; i < n; i++) F.quadro(ms); await F.pintar(); };
  F.ate = async (passos, chegaram = 1e9) => { const s = testeDoEditor.sim; for (let k = 0; k < 40 && s.passos < passos && s.chegaram.length < chegaram; k++) F.quadro(4000 / 60); await F.pintar(); return [s.passos, s.chegaram.length, s.sairam.length]; };
  let s = 123456789; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
`;

export async function abrirPagina(b, srv, lado, dpr) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  const erros = [], console_ = [];
  await ctx.addInitScript(ANTES);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`.replaceAll(`${srv.origem}/${lado}/`, "")));
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => window.i160, null, { polling: 50 });
  await page.evaluate(async () => { await document.fonts.ready; await F.rodar(2); });
  return { page, ctx, cdp: await ctx.newCDPSession(page), erros, console: console_ };
}

export const rodar = (page, n, ms) => page.evaluate(([n, ms]) => F.rodar(n, ms), [n, ms]);
export const abrirPista = async (page, pista) => {
  await page.evaluate(async ([def, id]) => {
    i160.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
    await F.rodar(2);
  }, [definicao(pista), pista]);
};
export const mouse = (cdp, type, [x, y], buttons = 0) => cdp.send("Input.dispatchMouseEvent", {
  type, x, y, button: type === "mouseMoved" && !buttons ? "none" : "left", buttons, clickCount: type === "mouseMoved" ? 0 : 1,
});
export async function clicar({ page, cdp }, seletor) {
  const p = await page.evaluate((s) => {
    const e = document.querySelector(s);
    e.scrollIntoView({ block: "nearest" });
    const r = e.getBoundingClientRect();
    const p = [r.left + r.width / 2, r.top + r.height / 2];
    if (!r.width || !e.contains(document.elementFromPoint(...p))) throw new Error("fora do alcance do mouse: " + s);
    return p;
  }, seletor);
  await mouse(cdp, "mouseMoved", p);
  await mouse(cdp, "mousePressed", p, 1);
  await mouse(cdp, "mouseReleased", p);
}

const TECLAS = {
  e: ["KeyE", 69, 0],
  z: ["KeyZ", 90, 2],
  y: ["KeyY", 89, 2],
  ArrowRight: ["ArrowRight", 39, 0],
  ArrowDown: ["ArrowDown", 40, 0],
  Delete: ["Delete", 46, 0],
};

export async function apertar({ page, cdp }, key, repetir = 0) {
  const [code, vk, modifiers] = TECLAS[key];
  const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  const letra = key === "e" ? { text: key, unmodifiedText: key } : {};
  const type = letra.text ? "keyDown" : "rawKeyDown";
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
    const r = document.getElementById("ed-recados"), t = r.textContent; r.replaceChildren();
    const c = document.getElementById("ed-opcoes-lado");
    const bs = ["teste-barra", "ed-barra", "ed-lista"].map((id) => document.getElementById(id));
    if (redesenhar) {
      if (c) c.style.display = "none";
      for (const b of bs) b.style.visibility = "hidden";
      await F.pintar();
      if (c) c.style.display = "";
      for (const b of bs) b.style.visibility = "";
    }
    if (plantar && !document.getElementById("i160-px")) {
      const n = devicePixelRatio, d = document.createElement("canvas");
      d.id = "i160-px"; d.width = d.height = n;
      const g = d.getContext("2d"); g.fillStyle = "#f0f"; g.fillRect(0, 0, 1, 1);
      d.style.cssText = "position:fixed;left:640px;top:400px;width:1px;height:1px;image-rendering:pixelated;z-index:2147483647;pointer-events:none";
      document.body.append(d);
    }
    await F.pintar();
    let e = `${F.quadros}|${t}|`;
    if (!document.getElementById("ed-construcao").hidden) e += i160.estado();
    const s = window.testeDoEditor?.sim;
    if (s) {
      e += JSON.stringify([
        s.passos, s.tempo, s.largou, testeDoEditor.modo, testeDoEditor.pausado, testeDoEditor.cam,
        s.bolinhas.length, s.chegaram.length, s.sairam.length,
        document.getElementById("teste-barra").textContent,
        (await import("./fisica.js")).assinatura(s),
      ]);
    }
    return e;
  }, [!!p.plantar, !p.cru]);
  const png = await page.screenshot({ animations: "disabled" });
  l.push({ nome, png, sha: sha(png), estado: sha(estado) });
}
