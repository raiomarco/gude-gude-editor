// I184: prova do Worker de verdade (?worker=1) no navegador (Chrome headless em software).
// Subcomandos:
//   corrida <saida.jsonl> --pista <cima1|cima4-corte|tudo-caro> [--dpr 1] [--mutante] [--png <pasta>]
//     Compara V (v2.97 d0b95eca na página) contra W (candidata d9377623 com ?worker=1),
//     V2 (v2.97 ruído), X (W com 1 pixel plantado) e opcional M (W com turbo 1% mais forte no fisica.js do Worker).
//     Confere imagem pixel-a-pixel, estado da UI e assinatura exata da física (assinatura(sim)) em 2D e 3D,
//     largada, meio, pausa, perto do fim, recomeçar, bandeira/checkpoint e voltar ao editor.
//   falhas <saida.jsonl>
//     Testa com relógio real e ?worker=1:
//     (1) Worker falha na abertura (erro de rede/script em teste-worker.js): cai para a página com grade nova
//         (adiarCelulas: true), sem travar, e a corrida sai com a mesma assinatura da v2.97.
//     (2) Worker falha no meio (exceção no passo 60 dentro do Worker): mostra aviso sem travar, botão Recomeçar
//         volta para a página com grade nova, e a nova corrida sai com a mesma assinatura da v2.97.
//     (3) Worker e grade nova juntos (uso normal com ?worker=1 em cima1, cima4-corte e tudo-caro, alternando 2D/3D,
//         recomeçar, checkpoint e troca de pista): zero erros no console, zero pageerror, zero 404.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { BASE, CAND, definicao, mouse, resolverChromium, resolverPlaywright, sha } from "./comum.mjs";
import { diferenca } from "./png.mjs";

const { values: o, positionals: [modoProva, saida] } = parseArgs({
  allowPositionals: true,
  options: {
    pista: { type: "string", default: "cima1" },
    dpr: { type: "string", default: "1" },
    png: { type: "string", default: "" },
    mutante: { type: "boolean", default: false },
  },
});

const dpr = +o.dpr;
const repo = fileURLToPath(new URL("../../", import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const longe = [3, 400];
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

const SONDA_EDITOR = `
{
  const livres = () => rascunho.blocos.filter((b) => !/^(comeco|final|arco|portal|botao|porta)/.test(b.tipo) && !BLOCOS[b.tipo].semGiro);
  const mira = (b, zoom) => { const c = infoDe(b.id).caixa; cam.zoom = zoom; cam.x = (c.x1 + c.x2) / 2; cam.y = (c.y1 + c.y2) / 2; };
  window.i184w = {
    abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
    bandeira() {
      rascunho.checkpoints = [];
      const f = rascunho.blocos.find((b) => b.tipo.startsWith("final")), l = f ? infoDe(f.id).caixa : null;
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
  };
}
`;

function trocar(s, de, para) {
  assert.equal(s.split(de).length, 2, `âncora ausente: ${de}`);
  return s.replace(de, para);
}

function lerArvore(ref, { sondaAssinaturaWorker = false, mutanteTurbo = false, falhaWorker = null } = {}) {
  const m = new Map();
  for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", ref).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js")) {
      let t = corpo.toString("utf8");
      if (nome === "editor.js") t += SONDA_EDITOR;
      if (nome === "fisica.js" && mutanteTurbo) {
        t = trocar(t, "const kt = t.forca * b.massa * PASSO;", "const kt = t.forca * 1.01 * b.massa * PASSO;");
      }
      if (nome === "teste-worker.js" && sondaAssinaturaWorker) {
        t = trocar(
          t,
          "    numeros, extras, eventos, pedacos,",
          "    numeros, extras, eventos, pedacos, assinaturaSonda: assinatura(sim),",
        );
      }
      if (nome === "teste-no-worker.js" && sondaAssinaturaWorker) {
        t = trocar(
          t,
          '  if ("gradeDosPisos" in m) sim.gradeDosPisos = m.gradeDosPisos;',
          '  if ("gradeDosPisos" in m) sim.gradeDosPisos = m.gradeDosPisos;\n  if ("assinaturaSonda" in m) sim._assinaturaSonda = m.assinaturaSonda;',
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
        );
      }
      corpo = Buffer.from(t);
    }
    m.set(nome, corpo);
  }
  return m;
}

async function servirMapas(specs) {
  const arvores = {};
  for (const [k, cfg] of Object.entries(specs)) arvores[k] = lerArvore(cfg.ref, cfg);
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
  return { origem: `http://127.0.0.1:${s.address().port}`, pedidos, fechar: () => { s.closeAllConnections(); s.close(); } };
}

async function abrirChrome() {
  const { chromium } = await import(pathToFileURL(resolverPlaywright()).href);
  const b = await chromium.launch({
    headless: true,
    executablePath: resolverChromium(),
    args: ["--mute-audio", "--disable-gpu", "--disable-accelerated-2d-canvas", "--disable-gpu-rasterization", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1"],
  });
  const { gpu } = await (await b.newBrowserCDPSession()).send("SystemInfo.getInfo");
  const canvas = gpu.featureStatus?.["2d_canvas"] || "";
  if (!/software|disabled/.test(canvas)) { await b.close(); throw new Error("canvas não é por software: " + canvas); }
  return { b, info: { chrome: b.version(), canvas } };
}

// Relógio determinístico compatível com desenharQuadroDoWorker (espera testeDoEditor.quadroPendente)
const RELOGIO_W = `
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
  F.esperar = async () => { while (window.testeDoEditor?.quadroPendente) await window.testeDoEditor.quadroPendente; };
  F.quadro = async (ms) => {
    F.agora += ms; F.quadros++;
    for (const [id, [quando, f]] of [...F.esperas]) if (quando <= F.agora && F.esperas.delete(id)) f();
    const l = [...F.fila.values()]; F.fila.clear();
    for (const f of l) f(F.agora);
    await F.esperar();
  };
  F.rodar = async (n = 1, ms = 1000 / 60) => { for (let i = 0; i < n; i++) await F.quadro(ms); await F.pintar(); };
  F.ate = async (passos, chegaram = 1e9) => {
    const s = testeDoEditor.sim;
    for (let k = 0; k < 40 && s.passos < passos && s.chegaram.length < chegaram; k++) await F.quadro(4000 / 60);
    await F.pintar();
    return [s.passos, s.chegaram.length, s.sairam.length];
  };
  let s = 123456789;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
`;

const SO_SEMENTE = `
{
  let s = 123456789;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
`;

async function clicar({ page, cdp }, seletor) {
  const p = await page.evaluate((s) => {
    const e = document.querySelector(s);
    e.scrollIntoView({ block: "nearest" });
    const r = e.getBoundingClientRect(), p = [r.left + r.width / 2, r.top + r.height / 2];
    if (!r.width || !e.contains(document.elementFromPoint(...p))) throw new Error("fora do alcance do mouse: " + s);
    return p;
  }, seletor);
  await mouse(cdp, "mouseMoved", p); await mouse(cdp, "mousePressed", p, 1); await mouse(cdp, "mouseReleased", p);
}

async function fotoW(p, nome, l) {
  const { page } = p;
  await page.evaluate(() => F.rodar(2, 200));
  const estado = await page.evaluate(async ([plantar]) => {
    const r = document.getElementById("ed-recados"), t = r.textContent; r.replaceChildren();
    const c = document.getElementById("ed-opcoes-lado");
    const bs = ["teste-barra", "ed-barra", "ed-lista"].map((id) => document.getElementById(id));
    if (c) c.style.display = "none";
    for (const b of bs) b.style.visibility = "hidden";
    await F.pintar();
    if (c) c.style.display = "";
    for (const b of bs) b.style.visibility = "";
    if (plantar && !document.getElementById("i184-px")) {
      const n = devicePixelRatio, d = document.createElement("canvas");
      d.id = "i184-px"; d.width = d.height = n;
      const g = d.getContext("2d"); g.fillStyle = "#f0f"; g.fillRect(0, 0, 1, 1);
      d.style.cssText = "position:fixed;left:640px;top:400px;width:1px;height:1px;image-rendering:pixelated;z-index:2147483647;pointer-events:none";
      document.body.append(d);
    }
    await F.pintar();
    const s = window.testeDoEditor?.sim;
    const hashFisica = s ? (s._assinaturaSonda || (await import("./fisica.js")).assinatura(s)) : null;
    return JSON.stringify([
      F.quadros, t,
      s && [s.passos, s.tempo, s.largou, testeDoEditor.modo, testeDoEditor.pausado, testeDoEditor.cam, s.bolinhas.length, s.chegaram.length, s.sairam.length, document.getElementById("teste-barra").textContent, hashFisica],
    ]);
  }, [!!p.plantar]);
  const png = await page.screenshot({ animations: "disabled" });
  l.push({ nome, png, sha: sha(png), estado: sha(estado), bruto: estado });
}

async function rodarCorrida() {
  const anotar = (x) => appendFileSync(saida, JSON.stringify({ prova: "worker-corrida", pista: o.pista, dpr, candidata: CAND, ...x }) + "\n");
  const specs = {
    V: { ref: BASE },
    W: { ref: CAND, sondaAssinaturaWorker: true },
    V2: { ref: BASE },
    X: { ref: CAND, sondaAssinaturaWorker: true },
    ...(o.mutante ? { M: { ref: CAND, sondaAssinaturaWorker: true, mutanteTurbo: true } } : {}),
  };
  const lados = Object.keys(specs);
  const srv = await servirMapas(specs);
  const { b, info } = await abrirChrome();
  const r = {};
  try {
    const fim = await Promise.allSettled(lados.map(async (lado) => {
      const t0 = Date.now();
      const usaWorker = lado === "W" || lado === "X" || lado === "M";
      const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
      await ctx.addInitScript(RELOGIO_W);
      const page = await ctx.newPage();
      const erros = [], console_ = [];
      page.on("pageerror", (e) => erros.push(e.message));
      page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`.replaceAll(`${srv.origem}/${lado}/`, "")));
      await page.goto(`${srv.origem}/${lado}/index.html${usaWorker ? "?worker=1" : ""}`, { waitUntil: "load" });
      await page.waitForFunction(() => window.i184w, null, { polling: 50 });
      await page.evaluate(async () => { await document.fonts.ready; await F.rodar(2); });
      const p = { page, ctx, cdp: await ctx.newCDPSession(page), plantar: lado === "X" };
      const l = [], marcos = {};
      const ler = (e, a) => page.evaluate(e, a);
      const abrirTeste = async () => {
        await clicar(p, "#ed-testar");
        await page.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
        await mouse(p.cdp, "mouseMoved", longe);
        await ler(() => F.rodar(2));
        const temMotor = await ler(() => !!window.testeDoEditor.motor);
        exigir(temMotor === usaWorker, `${lado}: motor esperado=${usaWorker}, obtido=${temMotor}`);
      };
      const modo = async (m) => { await clicar(p, `[data-modo="${m}"]`); await mouse(p.cdp, "mouseMoved", longe); await ler(() => F.rodar(1)); };
      const ate = async (passos, chegaram) => {
        for (;;) {
          const res = await ler(([a, b]) => F.ate(a, b), [passos, chegaram ?? 1e9]);
          if (res[0] >= passos || res[1] >= (chegaram ?? 1e9)) return res;
        }
      };
      const momento = async (nome) => {
        marcos[nome] = await ler(() => {
          const s = testeDoEditor.sim;
          return [s.passos, s.chegaram.length, s.sairam.length, !!testeDoEditor.motor];
        });
        await fotoW(p, `${nome}, 2D`, l);
        await modo("3d");
        await fotoW(p, `${nome}, 3D`, l);
        await ler(() => {
          const t = testeDoEditor, v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1];
          F.cam = { ...t.cam };
          if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.8 });
        });
        await fotoW(p, `${nome}, 3D de perto`, l);
        await modo("simples");
        await fotoW(p, `${nome}, 2D de perto`, l);
        await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
      };

      await ler(async ([def, id]) => { i184w.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); await F.rodar(2); }, [definicao(o.pista), o.pista]);
      await abrirTeste();
      await momento("largada");
      await clicar(p, "#teste-largar");
      await mouse(p.cdp, "mouseMoved", longe);
      await ler(() => F.rodar(45));
      exigir(await ler(() => testeDoEditor.sim.largou), `${lado}: não largou`);
      await momento("logo depois de largar");
      await ate(o.pista === "cima1" ? 900 : 1200);
      await momento("meio");
      const pausar = () => ler(() => document.querySelector('[data-teste="pausar"]').click());
      await pausar();
      const a = await ler(() => testeDoEditor.sim.passos);
      await fotoW(p, "pausado", l);
      await ler(() => F.rodar(30));
      exigir((await ler(() => testeDoEditor.sim.passos)) === a && (await ler(() => testeDoEditor.pausado)), `${lado}: andou pausado`);
      await pausar();
      await ler(() => F.rodar(10));
      exigir((await ler(() => testeDoEditor.sim.passos)) > a, `${lado}: não voltou da pausa`);
      await fotoW(p, "de volta da pausa", l);
      if (o.pista === "cima1") { await ate(9000, 100); await momento("perto do fim"); }
      await clicar(p, "#teste-recomecar");
      await page.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled && window.testeDoEditor.sim.passos === 0, null, { polling: 50, timeout: 60000 });
      await ler(() => F.rodar(3));
      await clicar(p, "#teste-largar");
      await mouse(p.cdp, "mouseMoved", longe);
      await ate(240);
      await fotoW(p, "recomeçado", l);
      await clicar(p, "#teste-voltar");
      await ler(() => F.rodar(2));

      // Bandeira perto do Final
      const bandeira = await ler(() => i184w.bandeira());
      if (bandeira) {
        await abrirTeste();
        await momento("largada da bandeira");
        await clicar(p, "#teste-largar");
        await mouse(p.cdp, "mouseMoved", longe);
        await ate(o.pista === "cima1" ? 60 : 180);
        await momento("fim da pista, pela bandeira");
        await clicar(p, "#teste-voltar");
        await ler(() => F.rodar(2));
      }

      await new Promise((ok) => setTimeout(ok, 200));
      const falhas = srv.pedidos.filter(([c, s]) => s !== 200 && c.startsWith(`/${lado}/`)).map(([c]) => c.replace(`/${lado}/`, ""));
      r[lado] = { l, marcos, bandeira, console: console_, erros, falhas };
      anotar({
        lado, usaWorker, ...info, segundos: Math.round((Date.now() - t0) / 1000),
        marcos, bandeira, pedidos: srv.pedidos.filter(([c]) => c.startsWith(`/${lado}/`)).length,
        falhas, console: console_, erros,
        fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })),
      });
      await ctx.close();
    }));
    const errosRun = fim.filter((x) => x.status === "rejected").map((x) => x.reason.message);
    if (errosRun.length) throw new Error(errosRun.join("\n"));
  } finally {
    await b.close();
    srv.fechar();
  }

  const V = r.V, W = r.W;
  const limpo = {
    console: JSON.stringify(V.console) === JSON.stringify(W.console) && W.console.length === 0,
    semErros: !W.erros.length && !W.falhas.length,
    V: [V.console.length, V.erros.length, V.falhas.length],
    W: [W.console.length, W.erros.length, W.falhas.length],
  };
  const c = {
    cenas: V.l.length, imagem: 0, estado: 0, ruidoImagem: 0, ruidoEstado: 0, pixel: 0,
    imagensDistintas: new Set(V.l.map((x) => x.sha)).size,
    mutante: r.M ? { cenas: r.M.l.length, imagem: 0, estado: 0, primeiras: [] } : undefined,
  };
  const ruins = [];
  exigir(["W", "V2", "X"].every((k) => r[k].l.length === V.l.length), "lados com números de cenas diferentes");
  if (o.png) mkdirSync(o.png, { recursive: true });
  V.l.forEach((v, i) => {
    const q = (k) => r[k].l[i];
    const im = q("W").sha === v.sha, es = q("W").estado === v.estado;
    const ri = q("V2").sha === v.sha, re = q("V2").estado === v.estado;
    const px = q("X").sha !== q("W").sha;
    const dp = px ? diferenca(q("W").png, q("X").png) : null;
    const dx = dp && dp.caixa[0] <= 640 * dpr && dp.caixa[2] >= 640 * dpr && dp.caixa[1] <= 400 * dpr && dp.caixa[3] >= 400 * dpr ? dp.n : 0;
    c.imagem += im; c.estado += es; c.ruidoImagem += ri; c.ruidoEstado += re; c.pixel += dx > 0;
    const m = r.M?.l[i];
    if (m) {
      const mi = m.sha !== q("W").sha, me = m.estado !== q("W").estado;
      c.mutante.imagem += mi; c.mutante.estado += me;
      if ((mi || me) && c.mutante.primeiras.length < 3) c.mutante.primeiras.push(v.nome + (mi ? " (imagem)" : " (só estado)"));
    }
    const ruim = !(im && es && ri && re && dx > 0);
    if (ruim) ruins.push({ nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VW: im ? null : diferenca(v.png, q("W").png), VV2: ri ? null : diferenca(v.png, q("V2").png) });
    if (o.png && ruim) for (const k of ["V", "W", "V2", "X"]) writeFileSync(`${o.png}/worker-${o.pista}-${dpr}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
  });
  const passou = !ruins.length && limpo.console && limpo.semErros && (!r.M || c.mutante.imagem > 0);
  anotar({ resumo: c, ruins, limpo, passou });
  console.log("worker-corrida", o.pista, "DPR", dpr, JSON.stringify(c), JSON.stringify(limpo), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : "");
  process.exitCode = passou ? 0 : 1;
}

async function rodarFalhas() {
  const anotar = (x) => appendFileSync(saida, JSON.stringify({ prova: "worker-falhas", candidata: CAND, ...x }) + "\n");
  const specs = {
    V: { ref: BASE },
    W: { ref: CAND },
    FA: { ref: CAND, falhaWorker: "abertura" },
    FM: { ref: CAND, falhaWorker: "meio" },
  };
  const srv = await servirMapas(specs);
  const { b, info } = await abrirChrome();
  const resultados = [];

  async function assinaturaBase(pista, passosAlvo, sementeAlvo, tempoDaLargada) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${srv.origem}/V/index.html`, { waitUntil: "load" });
    const hash = await page.evaluate(async ([def, id, passosAlvo, sementeAlvo, tempoDaLargada]) => {
      const { montarPista, PISTAS_OFICIAIS } = await import("./blocos.js");
      const { PASSO, criarSimulacao, largar, passo, assinatura, liberar } = await import("./fisica.js");
      const { default: RAPIER } = await import("./rapier2d-compat-0.14.0.es.js");
      await RAPIER.init();
      const analise = montarPista(def || PISTAS_OFICIAIS[id], { quantas: 1000 });
      const sim = criarSimulacao(RAPIER, analise.pista, { quantas: 200, semente: sementeAlvo, lugares: null });
      const partida = tempoDaLargada === null ? -1 : Math.round(tempoDaLargada / PASSO);
      for (let i = 0; i < passosAlvo; i++) {
        if (i === partida) largar(sim);
        passo(sim);
      }
      const h = assinatura(sim);
      liberar(sim);
      return h;
    }, [definicao(pista), pista, passosAlvo, sementeAlvo, tempoDaLargada]);
    await ctx.close();
    return hash;
  }

  try {
    // 1) Falha na abertura do Worker: cai para a página com grade nova, sem travar, mesma assinatura da v2.97
    for (const pista of ["cima1", "tudo-caro"]) {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addInitScript(SO_SEMENTE);
      const page = await ctx.newPage();
      const pageErrors = [], consoleMsgs = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => consoleMsgs.push(`${m.type()}: ${m.text()}`));
      await page.goto(`${srv.origem}/FA/index.html?worker=1`, { waitUntil: "load" });
      await page.waitForFunction(() => window.i184w, null, { polling: 50 });
      await page.evaluate(async ([def, id]) => { i184w.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
      await page.click("#ed-testar");
      await page.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const estadoAntesLargar = await page.evaluate(() => ({
        motor: !!testeDoEditor.motor,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        temCompletarCelulas: typeof testeDoEditor.sim.completarCelulas === "function",
        semente: testeDoEditor.sim.semente,
      }));
      await page.click("#teste-largar");
      await page.waitForFunction(() => window.testeDoEditor.sim && window.testeDoEditor.sim.passos >= 180, null, { timeout: 30000 });
      // pausa para ler a assinatura num passo exato
      await page.evaluate(() => document.querySelector('[data-teste="pausar"]').click());
      await page.waitForTimeout(100);
      const apos = await page.evaluate(async () => {
        const s = testeDoEditor.sim;
        const { assinatura } = await import("./fisica.js");
        return { passos: s.passos, tempoDaLargada: s.tempoDaLargada, assinatura: assinatura(s), semente: s.semente, motor: !!testeDoEditor.motor };
      });
      // volta e abre uma 2a vez para confirmar que não trava
      await page.click("#teste-voltar");
      await page.waitForSelector("#ed-barra", { state: "visible", timeout: 10000 });
      await page.click("#ed-testar");
      await page.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const segundaVez = await page.evaluate(() => ({ motor: !!testeDoEditor.motor, workerIndisponivel: !!testeDoEditor.workerIndisponivel }));
      await page.click("#teste-voltar");
      await ctx.close();

      const hashV = await assinaturaBase(pista, apos.passos, apos.semente, apos.tempoDaLargada);
      const passou = !estadoAntesLargar.motor && estadoAntesLargar.workerIndisponivel && !apos.motor &&
        apos.passos >= 180 && apos.assinatura === hashV && !segundaVez.motor && segundaVez.workerIndisponivel &&
        pageErrors.length === 0 && !consoleMsgs.some((t) => t.startsWith("error:"));
      const reg = { caso: "falha-abertura", pista, ...info, estadoAntesLargar, apos, hashV, segundaVez, pageErrors, consoleMsgs, passou };
      resultados.push(reg); anotar(reg);
      console.log("falha-abertura", pista, JSON.stringify({ passos: apos.passos, assinaturaIgual: apos.assinatura === hashV, workerIndisponivel: estadoAntesLargar.workerIndisponivel, pageErrors: pageErrors.length }), passou ? "PASSOU" : "REPROVOU");
    }

    // 2) Falha no meio da corrida (passo 60): mostra erro sem travar, Recomeçar cai na página com grade nova e corre igual à v2.97
    for (const pista of ["cima1", "tudo-caro"]) {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addInitScript(SO_SEMENTE);
      const page = await ctx.newPage();
      const pageErrors = [], consoleMsgs = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => consoleMsgs.push(`${m.type()}: ${m.text()}`));
      await page.goto(`${srv.origem}/FM/index.html?worker=1`, { waitUntil: "load" });
      await page.waitForFunction(() => window.i184w, null, { polling: 50 });
      await page.evaluate(async ([def, id]) => { i184w.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
      await page.click("#ed-testar");
      await page.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const iniciouComWorker = await page.evaluate(() => !!testeDoEditor.motor);
      await page.click("#teste-largar");
      // espera o aviso aparecer após a falha no passo 60
      await page.waitForFunction(() => {
        const av = document.getElementById("teste-situacao");
        return av && !av.hidden && av.textContent.includes("segundo plano parou");
      }, null, { timeout: 30000 });
      const naFalha = await page.evaluate(() => ({
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        aviso: document.getElementById("teste-situacao").textContent.trim(),
      }));
      // clica em Recomeçar dentro do aviso
      await page.locator("#teste-situacao button", { hasText: "Recomeçar" }).click();
      await page.waitForFunction(() => window.testeDoEditor.sim && !testeDoEditor.motor && !document.getElementById("teste-largar").disabled && document.getElementById("teste-situacao").hidden, null, { timeout: 30000 });
      const aposRecomecar = await page.evaluate(() => ({
        motor: !!testeDoEditor.motor,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        semente: testeDoEditor.sim.semente,
      }));
      await page.click("#teste-largar");
      await page.waitForFunction(() => window.testeDoEditor.sim && window.testeDoEditor.sim.passos >= 180, null, { timeout: 30000 });
      await page.evaluate(() => document.querySelector('[data-teste="pausar"]').click());
      await page.waitForTimeout(100);
      const apos = await page.evaluate(async () => {
        const s = testeDoEditor.sim;
        const { assinatura } = await import("./fisica.js");
        return { passos: s.passos, tempoDaLargada: s.tempoDaLargada, assinatura: assinatura(s), semente: s.semente, motor: !!testeDoEditor.motor };
      });
      await page.click("#teste-voltar");
      await page.waitForSelector("#ed-barra", { state: "visible", timeout: 10000 });
      await ctx.close();

      const hashV = await assinaturaBase(pista, apos.passos, apos.semente, apos.tempoDaLargada);
      const passou = iniciouComWorker && naFalha.workerIndisponivel && !aposRecomecar.motor &&
        apos.passos >= 180 && apos.assinatura === hashV && pageErrors.length === 0;
      const reg = { caso: "falha-meio", pista, ...info, iniciouComWorker, naFalha, aposRecomecar, apos, hashV, pageErrors, consoleMsgs, passou };
      resultados.push(reg); anotar(reg);
      console.log("falha-meio", pista, JSON.stringify({ iniciouComWorker, passos: apos.passos, assinaturaIgual: apos.assinatura === hashV, pageErrors: pageErrors.length }), passou ? "PASSOU" : "REPROVOU");
    }

    // 3) Worker + grade nova juntos, fluxo real completo em cima1, cima4-corte e tudo-caro, sem erro no console
    {
      const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors = [], consoleMsgs = [];
      page.on("pageerror", (e) => pageErrors.push(e.message));
      page.on("console", (m) => consoleMsgs.push(`${m.type()}: ${m.text()}`));
      srv.pedidos.length = 0;
      await page.goto(`${srv.origem}/W/index.html?worker=1`, { waitUntil: "load" });
      await page.waitForFunction(() => window.i184w, null, { polling: 50 });
      const pistasRes = [];
      for (const pista of ["cima1", "cima4-corte", "tudo-caro"]) {
        await page.evaluate(async ([def, id]) => { i184w.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
        await page.click("#ed-testar");
        await page.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
        const comWorker = await page.evaluate(() => ({ motor: !!testeDoEditor.motor, semCompletar: !testeDoEditor.sim.completarCelulas }));
        await page.click("#teste-largar");
        await page.waitForFunction(() => window.testeDoEditor.sim.passos >= 90, null, { timeout: 30000 });
        await page.click('[data-modo="3d"]');
        await page.waitForFunction(() => window.testeDoEditor.sim.passos >= 140, null, { timeout: 30000 });
        await page.click("#teste-recomecar");
        await page.waitForFunction(() => window.testeDoEditor.sim && !document.getElementById("teste-largar").disabled && window.testeDoEditor.sim.passos === 0, null, { timeout: 30000 });
        await page.click("#teste-largar");
        await page.waitForFunction(() => window.testeDoEditor.sim.passos >= 60, null, { timeout: 30000 });
        const fim = await page.evaluate(() => ({ passos: testeDoEditor.sim.passos, motor: !!testeDoEditor.motor, modo: testeDoEditor.modo }));
        await page.click('[data-modo="simples"]');
        await page.click("#teste-voltar");
        await page.waitForSelector("#ed-barra", { state: "visible", timeout: 10000 });
        pistasRes.push({ pista, comWorker, fim });
      }
      const falhasHttp = srv.pedidos.filter(([, s]) => s !== 200);
      await ctx.close();
      const passou = pistasRes.every((p) => p.comWorker.motor && p.comWorker.semCompletar && p.fim.motor && p.fim.passos >= 60) &&
        pageErrors.length === 0 && consoleMsgs.length === 0 && falhasHttp.length === 0;
      const reg = { caso: "worker-e-grade-juntos", ...info, pistasRes, pageErrors, consoleMsgs, falhasHttp, passou };
      resultados.push(reg); anotar(reg);
      console.log("worker-e-grade-juntos", JSON.stringify({ pistas: pistasRes.length, pageErrors: pageErrors.length, consoleMsgs: consoleMsgs.length, falhasHttp: falhasHttp.length }), passou ? "PASSOU" : "REPROVOU");
    }
  } finally {
    await b.close();
    srv.fechar();
  }

  const tudoOk = resultados.every((x) => x.passou);
  anotar({ resumo: { casos: resultados.length, passaram: resultados.filter((x) => x.passou).length }, passou: tudoOk });
  process.exitCode = tudoOk ? 0 : 1;
}

if (modoProva === "corrida") await rodarCorrida();
else if (modoProva === "falhas") await rodarFalhas();
else throw new Error("Uso: node worker.mjs <corrida|falhas> <saida.jsonl> ...");
