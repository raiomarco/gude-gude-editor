// S192: base comum para provas de uso longo, memória e pressão no Chrome headless (arc, Windows).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import os from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const REPO = fileURLToPath(new URL("../../", import.meta.url));
export const BASE = "d0b95eca";
export const CAND = process.env.CANDIDATA || "d9377623";
export const REF_PISTAS = "42702a83"; // origin/aud/f144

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

export function git(...args) {
  return execFileSync("git", args, { cwd: REPO, maxBuffer: 1 << 28, windowsHide: true });
}

export const sha = (x) => createHash("sha256").update(x).digest("hex").slice(0, 16);

export function baixarPrioridade() {
  try {
    os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL);
  } catch { /* ignora se não suportado */ }
}

// Checa no Windows se há jogo aberto (Roblox ativo > 500MB ou outro jogo conhecido).
export function checarJogo() {
  if (process.platform !== "win32") return { aberto: false };
  try {
    const cmd = [
      "$j = @();",
      "$r = @(Get-Process RobloxPlayerBeta -ErrorAction SilentlyContinue | Where-Object { $_.WorkingSet64 -gt 500MB });",
      "if ($r.Count) { $j += $r | ForEach-Object { \"$($_.ProcessName):$($_.Id):$([math]::Round($_.WorkingSet64/1MB))MB\" } }",
      "$o = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -match '^(cs2|dota2|VALORANT-Win64-Shipping|League of Legends|GenshinImpact|eldenring|Cyberpunk2077|GTA5|FortniteClient-Win64-Shipping|Overwatch|r5apex|bg3|bg3_dx11|Minecraft\\.Windows|javaw)$' -and $_.WorkingSet64 -gt 400MB });",
      "if ($o.Count) { $j += $o | ForEach-Object { \"$($_.ProcessName):$($_.Id):$([math]::Round($_.WorkingSet64/1MB))MB\" } }",
      "Write-Output ($j -join ',')",
    ].join(" ");
    const out = execFileSync("pwsh", ["-NoProfile", "-Command", cmd], { encoding: "utf8", windowsHide: true }).trim();
    if (out) return { aberto: true, processos: out };
  } catch { /* ignora falha momentânea */ }
  return { aberto: false };
}

export function exigirSemJogo() {
  const j = checarJogo();
  if (j.aberto) throw new Error(`JOGO_ABERTO: ${j.processos}`);
}

export function resolverPlaywright() {
  for (const c of [
    process.env.PLAYWRIGHT_CORE,
    "C:\\Users\\mbenl\\AppData\\Local\\npm-cache\\_npx\\9833c18b2d85bc59\\node_modules\\playwright-core\\index.mjs",
    "/home/raiomarco/.npm/_npx/d6c95a2c1e52845a/node_modules/playwright-core/index.mjs",
    "/home/raiomarco/.npm/_npx/9833c18b2d85bc59/node_modules/playwright-core/index.mjs",
  ]) {
    if (c && existsSync(c)) return c;
  }
  throw new Error("playwright-core não encontrado; defina PLAYWRIGHT_CORE");
}

export function resolverChromium() {
  for (const c of [
    process.env.CHROMIUM,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "/usr/bin/chromium",
  ]) {
    if (c && existsSync(c)) return c;
  }
  throw new Error("Chrome não encontrado; defina CHROMIUM");
}

const cachePistas = new Map();
export function definicao(id) {
  if (id === "cima1") return null; // oficial em blocos.js
  if (id === "vazia") return { nome: "Vazia S192", autor: "", tema: "claro", modo: "cima", blocos: [], checkpoints: [] };
  if (!cachePistas.has(id)) {
    const raw = git("show", `${REF_PISTAS}:bancada/pistas-estresse/${id}.json`).toString("utf8");
    cachePistas.set(id, JSON.parse(raw));
  }
  return structuredClone(cachePistas.get(id));
}

// Sonda injetada no editor.js (somente leitura + auxiliares determinísticos iguais em V e C).
export const SONDA_EDITOR = `
{
  const CHAVES = ["nome","tema","modo","jogo","paredes","ladoDasParedes","blocoDaParede","blocoDoPiso","blocoDoPoste","blocoDoObstaculo","postes","zonas","pisos","obstaculos","turbos","rotores","canhoes","funis","bumpers","caixas","arco","blocos","caminho","portais","saidasDePortal","botoes","portas","largada","porteira","vistaDaLargada","chegada","chegadaAtras","paredesTiradas","caixa","limites"];
  const bruto = (k, v) => (v instanceof Map || v instanceof Set ? [...v] : Object.is(v, -0) ? "-0" : v);
  const plano = (k, v) => (k === "ateAsParedes2" ? undefined : bruto(k, v));
  const hashStr = (s) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    return (a >>> 0).toString(16).padStart(8, "0") + (b >>> 0).toString(16).padStart(8, "0") + ":" + s.length;
  };
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const giraveis = () => rascunho.blocos.filter((b) => !BLOCOS[b.tipo].semGiro);
  const mira = (b, zoom) => {
    const inf = infoDe(b.id);
    if (!inf) return;
    const c = inf.caixa;
    cam.zoom = zoom;
    cam.x = (c.x1 + c.x2) / 2;
    cam.y = (c.y1 + c.y2) / 2;
  };
  let codificadorMod = null;
  window.s192 = {
    abrir(def) { abrirDefinicao(def); const a = document.getElementById("ed-atalhos"); if (a) a.hidden = true; },
    novaPista() { novaPista(); const a = document.getElementById("ed-atalhos"); if (a) a.hidden = true; },
    verTudo() { marcados = new Set(); mostrarPainel(); verTudo(); },
    blocosIds: () => rascunho ? rascunho.blocos.map((b) => b.id) : [],
    livresIds: () => rascunho ? livres().map((b) => b.id) : [],
    giraveisIds: () => rascunho ? giraveis().map((b) => b.id) : [],
    quantas: () => rascunho ? rascunho.blocos.length : 0,
    podeTestar: () => !!(rascunho && analise && podeTestar(analise)),
    emConstrucao: () => !document.getElementById("ed-construcao").hidden && document.getElementById("teste-externo").hidden,
    emLista: () => !document.getElementById("ed-lista").hidden,
    emTeste: () => !document.getElementById("teste-externo").hidden,
    marcar(ids, zoom = null) {
      marcados = new Set(Array.isArray(ids) ? ids : [ids]);
      mostrarPainel();
      const prim = blocoPorId([...marcados][0]);
      if (prim && zoom !== null) mira(prim, zoom);
      return [...marcados];
    },
    soltarEscolha() { marcados = new Set(); mostrarPainel(); },
    pegavel(id) {
      const inf = infoDe(id);
      if (!inf) return null;
      const c = inf.caixa, r = tela.getBoundingClientRect(), n = 16;
      let melhor = null;
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
        const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n;
        if (blocoEm(x, y) !== id) continue;
        const [sx, sy] = paraTela(x, y);
        if (sx < 40 || sy < 70 || sx > r.width - 40 || sy > r.height - 130) continue;
        if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy)) continue;
        if (document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
        const d = (i - n / 2) ** 2 + (j - n / 2) ** 2;
        if (!melhor || d < melhor[0]) melhor = [d, sx + r.left, sy + r.top];
      }
      return melhor && melhor.slice(1);
    },
    colocarBandeira() {
      if (!rascunho || !analise) return null;
      rascunho.checkpoints = [];
      const f = rascunho.blocos.find((b) => b.tipo.startsWith("final"));
      const l = f && infoDe(f.id) ? infoDe(f.id).caixa : { x1: 0, y1: 0 };
      const dist = (b) => { const c = infoDe(b.id).caixa; return Math.hypot(c.x1 - l.x1, c.y1 - l.y1); };
      const ordem = rascunho.blocos.filter((b) => !/^(comeco|final)/.test(b.tipo) && infoDe(b.id)).sort((a, b) => dist(a) - dist(b));
      for (const b of ordem) {
        const q = pontoDaBandeiraNaPeca(b.id);
        if (!q || pecaComChaoEm(...q) === null) continue;
        mira(b, 0.35);
        soltarBandeira(...paraTela(...q));
        if (checkpointsNoMundo().length) return [b.id, b.tipo];
      }
      return null;
    },
    limparBandeira() { if (rascunho) rascunho.checkpoints = []; },
    async resumoEstado() {
      if (!codificadorMod) codificadorMod = await import("./codigo.js");
      if (!rascunho || !analise) {
        return {
          tela: document.getElementById("ed-lista").hidden ? "outra" : "lista",
          rascunho: "nenhum",
          analise: "nenhuma",
          avisos: "nenhum",
          historico: "nenhum",
          codigo: "nenhum",
        };
      }
      const rascStr = JSON.stringify([rascunho.nome, rascunho.autor, rascunho.tema, rascunho.blocos, rascunho.checkpoints], bruto);
      const p = analise.pista;
      const analStr = JSON.stringify([CHAVES.map((k) => p[k]), analise.ok, analise.ligacoes, analise.cruzados, setas], plano);
      const avisStr = JSON.stringify([
        analise.erros.map((e) => [e.texto, e.bloco, e.semFinal, e.campo]),
        analise.avisos.map((a) => [a.texto, a.bloco, a.livre]),
        document.getElementById("ed-situacao").textContent,
      ], bruto);
      const histStr = JSON.stringify([historico.length, refeitos.length, historico, refeitos], bruto);
      let codStr;
      try {
        codStr = "OK:" + codificadorMod.codificar(rascunho, "Bancada");
      } catch (e) {
        codStr = "ERR:" + (e && e.message ? e.message : String(e));
      }
      return {
        tela: !document.getElementById("teste-externo").hidden ? "teste" : !document.getElementById("ed-construcao").hidden ? "editor" : "lista",
        nBlocos: rascunho.blocos.length,
        rascunho: hashStr(rascStr),
        analise: hashStr(analStr),
        avisos: hashStr(avisStr),
        historico: hashStr(histStr),
        codigo: hashStr(codStr),
        codigoLen: codStr.length,
        codigoErro: codStr.startsWith("ERR:") ? codStr : null,
        errosTxt: analise.erros.map((e) => e.texto),
        avisosCount: analise.avisos.length,
        histLens: [historico.length, refeitos.length],
        nome: rascunho.nome,
        tema: rascunho.tema,
      };
    },
    async detalhesEstado() {
      if (!codificadorMod) codificadorMod = await import("./codigo.js");
      const p = analise?.pista;
      let codStr = "";
      try { codStr = "OK:" + codificadorMod.codificar(rascunho, "Bancada"); } catch (e) { codStr = "ERR:" + (e?.message || e); }
      return {
        rascunho: JSON.stringify([rascunho.nome, rascunho.autor, rascunho.tema, rascunho.blocos, rascunho.checkpoints], bruto),
        partesPista: p ? Object.fromEntries(CHAVES.map((k) => [k, hashStr(JSON.stringify(p[k], plano) ?? "nada")])) : null,
        analiseMeta: analise ? { ok: analise.ok, ligacoes: hashStr(JSON.stringify(analise.ligacoes, plano)), cruzados: hashStr(JSON.stringify(analise.cruzados, plano)), setas: hashStr(JSON.stringify(setas, plano)) } : null,
        avisos: analise ? { erros: analise.erros.map((e) => e.texto), avisos: analise.avisos.map((a) => a.texto), situacao: document.getElementById("ed-situacao").textContent } : null,
        histLens: [historico.length, refeitos.length],
        codigo: codStr.slice(0, 200),
      };
    },
    canvasEditor: () => tela,
  };
}
`;

// Controles acusados (mutantes plantados na candidata para provar detecção).
export const CONTROLES = {
  // K1: guardado (montagemCompleta) que não percebe a edição quando o nº de blocos não muda
  K1_guardado_obsoleto(nome, texto) {
    if (nome !== "editor.js") return texto;
    const alvo = "const pronta = chave === null ? null : ultima?.chave === chave ? ultima : outra?.chave === chave ? outra : null;";
    assert.equal(texto.split(alvo).length, 2, "âncora K1 não encontrada em editor.js");
    const sub = "const pronta = chave === null ? null : (ultima && ultima.analise?.pista?.blocos?.length === rascunho.blocos.length) ? ultima : outra?.chave === chave ? outra : null;";
    return texto.replace(alvo, sub);
  },
  // K2: vazamento plantado de 1 canvas (512x512) por abertura de pista/ciclo
  K2_vazar_canvas(nome, texto) {
    if (nome !== "editor.js") return texto;
    const alvo = "function abrirDefinicao(def, montada) {";
    assert.equal(texto.split(alvo).length, 2, "âncora K2 não encontrada em editor.js");
    const sub = `function abrirDefinicao(def, montada) {
  window.__s192Vazados = window.__s192Vazados || [];
  { const _cv = document.createElement("canvas"); _cv.width = 512; _cv.height = 512; const _g = _cv.getContext("2d"); if (_g) { _g.fillStyle = "#ff00ff"; _g.fillRect(0, 0, 512, 512); } window.__s192Vazados.push(_cv); }`;
    return texto.replace(alvo, sub);
  },
};

export function lerArvore(ref, { mutantes = [], sonda = true, overrides = null } = {}) {
  const m = new Map();
  const nomes = git("ls-tree", "-r", "--full-tree", "--name-only", ref)
    .toString("utf8")
    .split("\n")
    .map((x) => x.trim())
    .filter((n) => n && MIME[extname(n)] && !n.startsWith("bancada/"));
  for (const nome of nomes) {
    let corpo = overrides?.has(nome) ? overrides.get(nome) : git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js")) {
      let t = Buffer.isBuffer(corpo) ? corpo.toString("utf8") : corpo;
      for (const mk of mutantes) {
        const fn = typeof mk === "function" ? mk : CONTROLES[mk];
        assert(fn, `mutante desconhecido: ${mk}`);
        t = fn(nome, t);
      }
      if (nome === "editor.js" && sonda) t += SONDA_EDITOR;
      corpo = Buffer.from(t, "utf8");
    }
    m.set(nome, corpo);
  }
  return m;
}

export async function servir(ladosObj) {
  const pedidos = [];
  const s = createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
    if (caminho === "/favicon.ico") { res.writeHead(204).end(); return; }
    const [, lado, ...resto] = caminho.split("/");
    const nome = resto.join("/") || "index.html";
    const corpo = ladosObj[lado]?.get(nome);
    const status = corpo ? 200 : 404;
    pedidos.push([lado, nome, status]);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)] || "application/octet-stream", "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return {
    origem: `http://127.0.0.1:${s.address().port}`,
    pedidos,
    falhasDe(lado) { return pedidos.filter(([l, , st]) => l === lado && st !== 200).map(([, n, st]) => `${st}:${n}`); },
    fechar() { s.closeAllConnections(); s.close(); },
  };
}

// Relógio controlado + semente PRNG determinística (idêntico em conceito ao i184).
export function initRelogioControlado(semente = 123456789) {
  return `
window.F = { agora: 1000, fila: new Map(), esperas: new Map(), n: 0, quadros: 0 };
{
  performance.now = () => F.agora;
  const raf = window.requestAnimationFrame.bind(window), st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window);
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
  F.quadro = (ms = 1000 / 60) => {
    F.agora += ms;
    F.quadros++;
    for (const [id, [quando, f]] of [...F.esperas]) {
      if (quando <= F.agora && F.esperas.delete(id)) f();
    }
    const l = [...F.fila.values()];
    F.fila.clear();
    for (const f of l) f(F.agora);
  };
  F.rodar = async (n = 1, ms = 1000 / 60) => { for (let i = 0; i < n; i++) F.quadro(ms); await F.pintar(); };
  F.ate = async (passos, chegaram = 1e9) => {
    const s = window.testeDoEditor?.sim;
    if (!s) return [0, 0, 0];
    for (let k = 0; k < 40 && s.passos < passos && s.chegaram.length < chegaram; k++) F.quadro(4000 / 60);
    await F.pintar();
    return [s.passos, s.chegaram.length, s.sairam.length];
  };
  let s = ${semente >>> 0};
  Math.random = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
`;
}

// Instrumentação de canvases vivos (via WeakRef) e ouvintes para Prova 2 e 3.
export const INIT_RASTREAR_RECURSOS = `
{
  const refs = [];
  const origCreate = Document.prototype.createElement;
  const origAdd = EventTarget.prototype.addEventListener;
  const origRem = EventTarget.prototype.removeEventListener;
  let totalAdd = 0, totalRem = 0;
  const porTipo = Object.create(null);

  Document.prototype.createElement = function(tag, opts) {
    const el = origCreate.call(this, tag, opts);
    if (String(tag).toLowerCase() === "canvas") {
      refs.push(new WeakRef(el));
    }
    return el;
  };

  EventTarget.prototype.addEventListener = function(type, listener, opts) {
    totalAdd++;
    porTipo[type] = (porTipo[type] || 0) + 1;
    return origAdd.call(this, type, listener, opts);
  };
  EventTarget.prototype.removeEventListener = function(type, listener, opts) {
    totalRem++;
    porTipo[type] = (porTipo[type] || 0) - 1;
    return origRem.call(this, type, listener, opts);
  };

  window.__s192Recursos = {
    medir() {
      const vistos = new Set();
      let vivos = 0, noDom = 0, foraDoDom = 0, pixelsTotal = 0, naoVazios = 0;
      const dim = Object.create(null);
      const mantidos = [];
      for (const wr of refs) {
        const c = wr.deref();
        if (!c) continue;
        mantidos.push(wr);
        if (vistos.has(c)) continue;
        vistos.add(c);
        vivos++;
        const px = (c.width || 0) * (c.height || 0);
        if (px > 0) naoVazios++;
        pixelsTotal += px;
        const dk = c.width + "x" + c.height + ":" + (c.isConnected ? "dom" : "off");
        dim[dk] = (dim[dk] || 0) + 1;
        if (c.isConnected) noDom++; else foraDoDom++;
      }
      refs.length = 0;
      for (const wr of mantidos) refs.push(wr);
      // Também inclui canvases já existentes no HTML estático (ex. #ed-tela, #teste-tela)
      for (const c of document.querySelectorAll("canvas")) {
        if (vistos.has(c)) continue;
        vistos.add(c);
        vivos++;
        noDom++;
        const px = (c.width || 0) * (c.height || 0);
        if (px > 0) naoVazios++;
        pixelsTotal += px;
        const dk = c.width + "x" + c.height + ":dom";
        dim[dk] = (dim[dk] || 0) + 1;
      }
      return {
        canvasesVivos: vivos,
        canvasesNaoVazios: naoVazios,
        canvasesNoDom: noDom,
        canvasesForaDoDom: foraDoDom,
        canvasPixelsTotal: pixelsTotal,
        canvasBytesEst: pixelsTotal * 4,
        canvasDimTop: Object.entries(dim).sort((a, b) => b[1] - a[1]).slice(0, 12),
        domNodes: document.querySelectorAll("*").length,
        listenersAdd: totalAdd,
        listenersRem: totalRem,
        listenersNet: totalAdd - totalRem,
        listenersPorTipo: Object.fromEntries(Object.entries(porTipo).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 10)),
      };
    },
    todosCanvasesVivos() {
      const out = [];
      const vistos = new Set();
      for (const c of document.querySelectorAll("canvas")) { vistos.add(c); out.push(c); }
      for (const wr of refs) { const c = wr.deref(); if (c && !vistos.has(c)) { vistos.add(c); out.push(c); } }
      return out;
    }
  };
}
`;

// Rastreia erros não tratados (console.error, pageerror, unhandledrejection).
export const INIT_REJEICOES = `
window.__s192Rejeicoes = [];
window.addEventListener("unhandledrejection", (ev) => {
  const r = ev.reason;
  window.__s192Rejeicoes.push(r && r.stack ? String(r.stack).slice(0, 300) : String(r));
});
`;

export async function lancarChrome({ exposeGc = false, rendererLimit = 2 } = {}) {
  baixarPrioridade();
  exigirSemJogo();
  const { chromium } = await import(pathToFileURL(resolverPlaywright()).href);
  const args = [
    "--mute-audio",
    "--disable-gpu",
    "--disable-accelerated-2d-canvas",
    "--disable-gpu-rasterization",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
    "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1",
    `--renderer-process-limit=${rendererLimit}`,
    "--no-first-run",
    "--disable-extensions",
    "--disable-sync",
    "--disable-component-update",
  ];
  if (exposeGc) args.push("--js-flags=--expose-gc");
  const b = await chromium.launch({
    headless: true,
    executablePath: resolverChromium(),
    args,
  });
  try {
    const sess = await b.newBrowserCDPSession();
    const { gpu } = await sess.send("SystemInfo.getInfo");
    const canvas = gpu.featureStatus?.["2d_canvas"] || "";
    return { b, info: { chrome: b.version(), canvas } };
  } catch (e) {
    await b.close();
    throw e;
  }
}

export async function abrirPagina(b, srv, lado, { dpr = 1, relogio = true, semente = 123456789, rastrearRecursos = false, query = "" } = {}) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  await ctx.addInitScript(INIT_REJEICOES);
  if (rastrearRecursos) await ctx.addInitScript(INIT_RASTREAR_RECURSOS);
  if (relogio) await ctx.addInitScript(initRelogioControlado(semente));
  const page = await ctx.newPage();
  const erros = [], consoleErros = [], consoleTodos = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => {
    const txt = `${m.type()}: ${m.text()}`;
    consoleTodos.push(txt);
    if (m.type() === "error" && !/favicon/.test(m.location().url || "")) consoleErros.push(txt);
  });
  const cdp = await ctx.newCDPSession(page);
  await page.goto(`${srv.origem}/${lado}/index.html${query}`, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  if (relogio) await page.evaluate(() => F.rodar(2));
  return { page, ctx, cdp, erros, consoleErros, consoleTodos, lado };
}

export async function rodar(page, n = 1, ms = 1000 / 60) {
  await page.evaluate(([a, b]) => F.rodar(a, b), [n, ms]);
}

export async function mouse(cdp, type, [x, y], buttons = 0) {
  const opt = { type, x, y, buttons };
  if (type !== "mouseMoved") { opt.button = "left"; opt.clickCount = 1; }
  await cdp.send("Input.dispatchMouseEvent", opt);
}

export async function clicar(p, sel, { relogio = true } = {}) {
  const q = await p.page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const r = e.getBoundingClientRect();
    return r.width && r.height ? [r.left + r.width / 2, r.top + r.height / 2] : null;
  }, sel);
  if (!q) return false;
  await mouse(p.cdp, "mouseMoved", q);
  await mouse(p.cdp, "mousePressed", q, 1);
  await mouse(p.cdp, "mouseReleased", q, 0);
  if (relogio) await rodar(p.page, 2);
  return true;
}

export const TECLAS = {
  e: ["KeyE", 69, 0, "e"],
  q: ["KeyQ", 81, 0, "q"],
  z: ["KeyZ", 90, 2, ""],
  y: ["KeyY", 89, 2, ""],
  c: ["KeyC", 67, 2, ""],
  v: ["KeyV", 86, 2, ""],
  d: ["KeyD", 68, 2, ""],
  a: ["KeyA", 65, 2, ""],
  ArrowLeft: ["ArrowLeft", 37, 0, ""],
  ArrowUp: ["ArrowUp", 38, 0, ""],
  ArrowRight: ["ArrowRight", 39, 0, ""],
  ArrowDown: ["ArrowDown", 40, 0, ""],
  Delete: ["Delete", 46, 0, ""],
};

export async function apertar({ page, cdp }, key, repetir = 0, { relogio = true } = {}) {
  const [code, vk, modifiers, text] = TECLAS[key];
  const base = { key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers };
  const letra = text ? { text, unmodifiedText: text } : {};
  const type = text ? "keyDown" : "rawKeyDown";
  await cdp.send("Input.dispatchKeyEvent", { type, ...base, ...letra });
  for (let k = 0; k < repetir; k++) {
    await cdp.send("Input.dispatchKeyEvent", { type, ...base, ...letra, autoRepeat: true });
    if (relogio && k % 3 === 2) await rodar(page, 1);
  }
}

export async function soltarTecla({ page, cdp }, key, { relogio = true } = {}) {
  const [code, vk, modifiers] = TECLAS[key];
  await cdp.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, windowsVirtualKeyCode: vk, nativeVirtualKeyCode: vk, modifiers });
  if (relogio) await rodar(page, 2);
}

export async function tecla(p, key, opts) {
  await apertar(p, key, 0, opts);
  await soltarTecla(p, key, opts);
}

export async function abrirPista(page, id, { relogio = true } = {}) {
  if (id === "vazia") {
    await page.evaluate(() => window.s192.novaPista());
  } else {
    const def = definicao(id);
    await page.evaluate(async ([d, nome]) => {
      const alvo = d || (await import("./blocos.js")).PISTAS_OFICIAIS[nome];
      window.s192.abrir(alvo);
    }, [def, id]);
  }
  if (relogio) await rodar(page, 2);
}

export async function capturarFoto(p) {
  const { page } = p;
  await rodar(page, 2, 200);
  await page.evaluate(async () => {
    const r = document.getElementById("ed-recados");
    if (r) r.replaceChildren();
    const c = document.getElementById("ed-opcoes-lado");
    const bs = ["teste-barra", "ed-barra", "ed-lista"].map((id) => document.getElementById(id)).filter(Boolean);
    if (c) c.style.display = "none";
    for (const b of bs) b.style.visibility = "hidden";
    await F.pintar();
    if (c) c.style.display = "";
    for (const b of bs) b.style.visibility = "";
    await F.pintar();
  });
  const png = await page.screenshot({ animations: "disabled" });
  return { png, sha: sha(png) };
}

export async function coletarErrosPagina(p, srv) {
  const rejeicoes = await p.page.evaluate(() => [...(window.__s192Rejeicoes || [])]).catch(() => []);
  return {
    pageErrors: [...p.erros],
    consoleErrors: [...p.consoleErros],
    unhandledRejections: rejeicoes,
    httpFalhas: srv.falhasDe(p.lado),
  };
}

export function criarPrng(semente) {
  let s = semente >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function garantirPasta(dir) {
  mkdirSync(dir, { recursive: true });
}
