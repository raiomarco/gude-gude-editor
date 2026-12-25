// W186: infraestrutura cross-browser (Firefox, WebKit, Chromium) sem depender de CDP.
// Serve cada lado direto de `git show`, injeta sonda neutra (window.w186) e relógio manual (window.F).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = fileURLToPath(new URL("../../", import.meta.url));
export const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });

export const BASE = "d0b95eca";
export const CAND = process.env.CANDIDATA || "d9377623";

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

const lerJson = (rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8"));
export const definicao = (id) =>
  id === "cima4-corte" ? lerJson("./pistas/cima4-corte.json") :
  id === "tudo-caro" ? lerJson("./pistas/tudo-caro.json") :
  null;

export function trocar(texto, de, para, rotulo) {
  const partes = texto.split(de);
  assert.equal(partes.length, 2, `esperava 1 ocorrência de ${rotulo || de}, veio ${partes.length - 1}`);
  return partes[0] + para + partes[1];
}

// Sonda neutra injetada no fim de editor.js, idêntica em base e candidata.
const SONDA = `
{
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const mira = (b, zoom) => { const c = infoDe(b.id).caixa; cam.zoom = zoom; cam.x = (c.x1 + c.x2) / 2; cam.y = (c.y1 + c.y2) / 2; };
  const CHAVES = ["nome","tema","modo","jogo","paredes","ladoDasParedes","blocoDaParede","blocoDoPiso","blocoDoPoste","blocoDoObstaculo","postes","zonas","pisos","obstaculos","turbos","rotores","canhoes","funis","bumpers","caixas","arco","blocos","caminho","portais","saidasDePortal","botoes","portas","largada","porteira","vistaDaLargada","chegada","chegadaAtras","paredesTiradas","caixa","limites"];
  const bruto = (k, v) => (v instanceof Map || v instanceof Set ? [...v] : Object.is(v, -0) ? "-0" : v);
  const plano = (k, v) => k === "ateAsParedes2" ? undefined : bruto(k, v);
  const resumo = (s) => {
    let a = 0xdeadbeef, b = 0x41c6ce57;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    return (a >>> 0).toString(16) + (b >>> 0).toString(16) + ":" + s.length;
  };
  window.w186 = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    verTudo() { marcados = new Set(); mostrarPainel(); verTudo(); },
    escolher(k, n, zoom = 0.45) { const l = livres(), b = l[Math.floor((l.length * (k + 1)) / (n + 1))]; marcados = new Set([b.id]); mostrarPainel(); mira(b, zoom); return b.id; },
    marcar(id) { const b = blocoPorId(id); marcados = new Set([b.id]); mostrarPainel(); mira(b, 0.45); },
    grupo(k, n, quantas, zoom) { const l = livres(), i = Math.floor((l.length * (k + 1)) / (n + 1)), g = l.slice(i, i + quantas); marcados = new Set(g.map((b) => b.id)); mostrarPainel(); mira(g[0], zoom); return g[0].id; },
    soltarEscolha() { marcados = new Set(); mostrarPainel(); },
    pegavel(id) {
      const c = infoDe(id).caixa, r = tela.getBoundingClientRect(), n = 24;
      let melhor = null;
      for (let i = 1; i < n; i++) for (let j = 1; j < n; j++) {
        const x = c.x1 + ((c.x2 - c.x1) * i) / n, y = c.y1 + ((c.y2 - c.y1) * j) / n;
        if (blocoEm(x, y) !== id) continue;
        const [sx, sy] = paraTela(x, y);
        if (botaoDoBlocoEm(sx, sy) || juntaEm(sx, sy) || alcaEm(sx, sy) || numeroEm(sx, sy) || document.elementFromPoint(sx + r.left, sy + r.top) !== tela) continue;
        const d = (i - n / 2) ** 2 + (j - n / 2) ** 2;
        if (!melhor || d < melhor[0]) melhor = [d, sx + r.left, sy + r.top];
      }
      return melhor && melhor.slice(1);
    },
    arraste: () => arraste && { tipo: arraste.tipo, ids: (arraste.ids || []).length, moveu: !!arraste.moveu },
    lugar: (id) => { const b = blocoPorId(id); return [b.x, b.y, b.params.giro]; },
    quantas: () => rascunho.blocos.length,
    setas: () => setas.length,
    erros: () => analise.erros.map((e) => e.texto),
    podeTestar: () => !document.getElementById("ed-testar").disabled,
    bandeira() {
      rascunho.checkpoints = [];
      const f = rascunho.blocos.find((b) => b.tipo.startsWith("final")), l = f ? infoDe(f.id).caixa : null;
      const d = (b) => { const c = infoDe(b.id).caixa; return Math.hypot(c.x1 - l.x1, c.y1 - l.y1); };
      const ordem = rascunho.blocos.filter((b) => !/^(comeco|final)/.test(b.tipo) && infoDe(b.id)).sort((a, b) => d(a) - d(b));
      for (const b of ordem) {
        const q = pontoDaBandeiraNaPeca(b.id);
        if (!q || pecaComChaoEm(...q) === null) continue;
        mira(b, 0.3);
        soltarBandeira(...paraTela(...q));
        if (checkpointsNoMundo().length) return [b.id, b.tipo];
      }
      return null;
    },
    semBandeira() { rascunho.checkpoints = []; },
    conteudo: () => JSON.stringify([rascunho.nome, rascunho.autor, rascunho.tema, rascunho.blocos.map(({ id, ...b }) => b)], bruto),
    pista: (semVersao) => { const p = analise.pista; return p && resumo(JSON.stringify([CHAVES.map((k) => (semVersao && k === "jogo" ? 0 : p[k])), analise.ok, analise.ligacoes, analise.cruzados], plano)); },
    estado: () => JSON.stringify([
      rascunho.nome, rascunho.autor, rascunho.tema, rascunho.blocos, rascunho.checkpoints,
      historico.length, refeitos.length,
      analise.erros.map((e) => e.texto), analise.avisos.map((e) => e.texto),
      document.getElementById("ed-situacao").textContent,
      [cam.x, cam.y, cam.zoom], [...marcados],
      document.getElementById("ed-setas").checked,
      resumo(JSON.stringify(setas, plano)), i160_pista_safe(),
    ]),
    telaEditor: () => tela,
  };
  const i160_pista_safe = () => window.w186.pista();
}
`;

export const MUTANTES = {
  E: ["editor.js", `anotarMudanca(); pendente = "seta"; }`, `anotarMudanca(); }`],
  T: ["fisica.js", "const kt = t.forca * b.massa * PASSO;", "const kt = t.forca * 1.01 * b.massa * PASSO;"],
};

export function lerLado(ref, opcoes = {}) {
  const { mutantes = [], sonda = true, sondaAssinaturaWorker = false, falhaWorker = null, quitarParar = false } = opcoes;
  const m = new Map();
  const arquivos = git("ls-tree", "-r", "--full-tree", "--name-only", ref)
    .toString()
    .split("\n")
    .filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"));
  for (const nome of arquivos) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js")) {
      let t = corpo.toString("utf8");
      for (const k of mutantes) {
        const [arq, de, para] = MUTANTES[k];
        if (arq !== nome) continue;
        t = trocar(t, de, para, `mutante ${k}`);
      }
      if (nome === "editor.js" && sonda) t += SONDA;
      if (nome === "externo.js" && quitarParar) {
        const n = t.split("pararDePreencher?.();").length - 1;
        assert.ok(n >= 2, `esperava >=2 ocorrências de pararDePreencher?.();, veio ${n}`);
        t = t.replaceAll("pararDePreencher?.();", "/* controle K: nao cancela */");
      }
      if (nome === "teste-worker.js" && sondaAssinaturaWorker) {
        t = trocar(
          t,
          "    numeros, extras, eventos, pedacos,",
          "    numeros, extras, eventos, pedacos, assinaturaSonda: assinatura(sim),",
          "sondaAssinaturaWorker worker",
        );
      }
      if (nome === "teste-no-worker.js" && sondaAssinaturaWorker) {
        t = trocar(
          t,
          '  if ("gradeDosPisos" in m) sim.gradeDosPisos = m.gradeDosPisos;',
          '  if ("gradeDosPisos" in m) sim.gradeDosPisos = m.gradeDosPisos;\n  if ("assinaturaSonda" in m) sim._assinaturaSonda = m.assinaturaSonda;',
          "sondaAssinaturaWorker proxy",
        );
      }
      if (nome === "teste-worker.js" && falhaWorker === "abertura") {
        t = 'throw new Error("falha simulada na abertura do worker");\n';
      }
      if (nome === "teste-worker.js" && falhaWorker === "meio") {
        t = trocar(
          t,
          "      while (sim.passos < m.ate) {\n        passo(sim);",
          '      while (sim.passos < m.ate) {\n        passo(sim);\n        if (sim.passos === 60) throw new Error("falha simulada no meio da corrida");',
          "falhaWorker meio",
        );
      }
      corpo = Buffer.from(t);
    }
    m.set(nome, corpo);
  }
  return m;
}

export async function servir(specs, opcoesSrv = {}) {
  const { cacheControl = "no-store" } = opcoesSrv;
  const arvores = {};
  for (const [lado, cfg] of Object.entries(specs)) {
    arvores[lado] = typeof cfg === "string" ? lerLado(cfg) : cfg instanceof Map ? cfg : lerLado(cfg.ref, cfg);
  }
  const pedidos = [];
  const s = createServer((req, res) => {
    const u = new URL(req.url, "http://x");
    const caminho = decodeURIComponent(u.pathname);
    if (caminho === "/favicon.ico") { res.writeHead(204).end(); return; }
    const [, lado, ...resto] = caminho.split("/");
    const nome = resto.join("/") || "index.html";
    const corpo = arvores[lado]?.get(nome);
    const status = corpo ? 200 : 404;
    pedidos.push({ caminho, lado, nome, status, metodo: req.method, secFetchDest: req.headers["sec-fetch-dest"] || null, ts: Date.now() });
    if (!corpo) { res.writeHead(404).end(); return; }
    const headers = { "Content-Type": MIME[extname(nome)] };
    if (cacheControl) headers["Cache-Control"] = cacheControl;
    res.writeHead(status, headers).end(corpo);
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
    "/home/raiomarco/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core/index.mjs",
  ]) {
    if (existsSync(c)) return c;
  }
  throw new Error("playwright-core não encontrado; defina PLAYWRIGHT_CORE");
}

export function resolverChromium() {
  if (process.env.CHROMIUM && existsSync(process.env.CHROMIUM)) return process.env.CHROMIUM;
  for (const c of [
    "/home/raiomarco/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
    "/usr/bin/chromium",
  ]) {
    if (existsSync(c)) return c;
  }
  throw new Error("Chromium não encontrado");
}

export async function abrirNavegador(motor = "firefox") {
  const pw = await import(pathToFileURL(resolverPlaywright()).href);
  if (motor === "firefox") {
    const b = await pw.firefox.launch({
      headless: true,
      firefoxUserPrefs: {
        "media.volume_scale": "0.0",
        "gfx.canvas.accelerated": false,
        "layers.acceleration.disabled": true,
        "gfx.webrender.software": true,
      },
    });
    return { b, info: { navegador: "firefox", versao: b.version() } };
  }
  if (motor === "webkit") {
    const b = await pw.webkit.launch({ headless: true });
    return { b, info: { navegador: "webkit", versao: b.version() } };
  }
  if (motor === "chromium") {
    const b = await pw.chromium.launch({
      headless: true,
      executablePath: resolverChromium(),
      args: [
        "--mute-audio",
        "--disable-gpu",
        "--disable-accelerated-2d-canvas",
        "--disable-gpu-rasterization",
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding",
      ],
    });
    return { b, info: { navegador: "chromium", versao: b.version() } };
  }
  throw new Error("navegador desconhecido: " + motor);
}

// Relógio determinístico compatível com página e Worker (espera testeDoEditor.quadroPendente).
export const RELOGIO = `
window.F = { agora: 1000, fila: new Map(), esperas: new Map(), n: 0, quadros: 0 };
{
  performance.now = () => F.agora;
  const raf = window.requestAnimationFrame.bind(window);
  const st = window.setTimeout.bind(window);
  const ct = window.clearTimeout.bind(window);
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
    F.agora += ms;
    F.quadros++;
    for (const [id, [quando, f]] of [...F.esperas]) if (quando <= F.agora && F.esperas.delete(id)) f();
    const l = [...F.fila.values()];
    F.fila.clear();
    for (const f of l) f(F.agora);
    await F.esperar();
  };
  F.rodar = async (n = 1, ms = 1000 / 60) => {
    for (let i = 0; i < n; i++) await F.quadro(ms);
    await F.pintar();
  };
  F.ate = async (passos, chegaram = 1e9, dt = 4000 / 60) => {
    const s = testeDoEditor.sim;
    for (let k = 0; k < 40 && s.passos < passos && s.chegaram.length < chegaram; k++) await F.quadro(dt);
    await F.pintar();
    return [s.passos, s.chegaram.length, s.sairam.length];
  };
  // Avança exatamente passo a passo (16.666... ms por quadro) para cravar o passo exato (ex: 420)
  F.ateExato = async (passosAlvo) => {
    const s = testeDoEditor.sim;
    let guard = 0;
    while (s.passos < passosAlvo && guard < passosAlvo * 3 + 200) {
      await F.quadro(1000 / 60);
      guard++;
    }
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

export const SO_SEMENTE = `
{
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

export async function abrirPagina(b, srv, lado, opcoes = {}) {
  const { dpr = 1, query = "", initScript = RELOGIO, esperarSonda = true } = opcoes;
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  if (initScript) await ctx.addInitScript(initScript);
  const page = await ctx.newPage();
  const erros = [], console_ = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`.replaceAll(`${srv.origem}/${lado}/`, "")));
  await page.goto(`${srv.origem}/${lado}/index.html${query}`, { waitUntil: "load" });
  if (esperarSonda) {
    await page.waitForFunction(() => window.w186, null, { polling: 50, timeout: 30000 });
    await page.evaluate(async () => {
      await document.fonts.ready;
      if (window.F?.rodar) await F.rodar(2);
    });
  }
  return { page, ctx, erros, console: console_ };
}

export const rodar = (page, n = 1, ms = 1000 / 60) => page.evaluate(([n, ms]) => F.rodar(n, ms), [n, ms]);

export async function abrirPista(page, pista) {
  await page.evaluate(async ([def, id]) => {
    w186.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
    if (window.F?.rodar) await F.rodar(2);
  }, [definicao(pista), pista]);
}

export const longe = [3, 400];

export async function clicar(p, seletor) {
  const pt = await p.page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) throw new Error("elemento não encontrado: " + s);
    e.scrollIntoView({ block: "nearest" });
    const r = e.getBoundingClientRect();
    const q = [r.left + r.width / 2, r.top + r.height / 2];
    if (!r.width || !e.contains(document.elementFromPoint(...q))) throw new Error("fora do alcance do mouse: " + s);
    return q;
  }, seletor);
  await p.page.mouse.move(pt[0], pt[1]);
  await p.page.mouse.down();
  await p.page.mouse.up();
}

// Gestos de teclado cross-browser (sem CDP).
// Para tecla segurada, usamos dispatch de KeyboardEvent ou keyboard.down repetido:
// no Firefox, keyboard.down repetido dispara repeat=true; Ctrl vai com keyboard.down("Control").
export async function apertar(p, key, repetir = 0) {
  const comCtrl = key === "z" || key === "y" || key === "a";
  if (comCtrl) await p.page.keyboard.down("Control");
  await p.page.keyboard.down(key);
  for (let k = 0; k < repetir; k++) {
    await p.page.keyboard.down(key);
    if (k % 3 === 2) await rodar(p.page, 1);
  }
}

export async function soltarTecla(p, key) {
  const comCtrl = key === "z" || key === "y" || key === "a";
  await p.page.keyboard.up(key);
  if (comCtrl) await p.page.keyboard.up("Control");
  await rodar(p.page, 2);
}

export async function tecla(p, key) {
  await apertar(p, key, 0);
  await soltarTecla(p, key);
}

export async function foto(p, nome, l, opcoes = {}) {
  const { page } = p;
  const { usarSondaWorker = false } = opcoes;
  await rodar(page, 2, 200);
  const estado = await page.evaluate(async ([plantar, redesenhar, usarSondaWorker]) => {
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
    if (plantar && !document.getElementById("w186-px")) {
      const n = devicePixelRatio, d = document.createElement("canvas");
      d.id = "w186-px";
      d.width = d.height = n;
      const g = d.getContext("2d");
      g.fillStyle = "#f0f";
      g.fillRect(0, 0, 1, 1);
      d.style.cssText = "position:fixed;left:640px;top:400px;width:1px;height:1px;image-rendering:pixelated;z-index:2147483647;pointer-events:none";
      document.body.append(d);
    }
    await F.pintar();
    let e = `${F.quadros}|${t}|`;
    if (!document.getElementById("ed-construcao").hidden) e += w186.estado();
    const s = window.testeDoEditor?.sim;
    if (s) {
      const ass = usarSondaWorker && "_assinaturaSonda" in s
        ? s._assinaturaSonda
        : (await import("./fisica.js")).assinatura(s);
      e += JSON.stringify([
        s.passos, s.tempo, s.largou, testeDoEditor.modo, testeDoEditor.pausado, testeDoEditor.cam,
        s.bolinhas.length, s.chegaram.length, s.sairam.length,
        document.getElementById("teste-barra").textContent,
        ass,
      ]);
    }
    return e;
  }, [!!p.plantar, !p.cru, usarSondaWorker]);
  const png = await page.screenshot({ animations: "disabled" });
  l.push({ nome, png, sha: sha(png), estado: sha(estado), bruto: estado.length > 4e6 ? null : estado });
}
