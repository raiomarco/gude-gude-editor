// F195: provas de imagem e comportamento da camada imediata no Testar 2D (v297/camada-ja).
// Relógio na mão, canvas por software. Cobre:
//  1. Imagem antes (<150 ms) e depois (>=150 ms) no Testar 2D, com e sem queda, DPR 1 e 2.
//     Antes de 150 ms: compara contra (a) o que a base mostra DEPOIS dos 150 ms na mesma pose (0 px)
//     e (b) o que a base mostra NAQUELE instante em vetor (mede pixels diferentes e nível RGB).
//  3. Queda de vários blocos em sequência: mesmo número de montagens de camada que a base.
//  4. Controles acusados: Q (espera pulada também na queda) e X (1 pixel plantado) + V2 (ruído 0).
//  5. Pista grande demais para a camada (fábrica devolve null): nada muda nem antes de 150 ms.
//  + Ciclo de vida: 2ª abertura, Recomeçar, 2D<->3D, checkpoint, zoom, contextrestored.
// uso: node camada-ja.mjs <saida.jsonl> --base <sha> --cand <sha> --pista <id> --dpr <1|2> [--controles] [--ciclo] [--grande]
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { chrome } from "./comum-i184.mjs";

const repo = fileURLToPath(new URL("../../../", import.meta.url));
const git = (...a) => execFileSync("git", a, { cwd: repo, maxBuffer: 1 << 28 });
const MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".woff2": "font/woff2", ".woff": "font/woff", ".svg": "image/svg+xml", ".png": "image/png", ".json": "application/json" };
const lerJson = (u) => JSON.parse(readFileSync(new URL(u, import.meta.url), "utf8"));
const definicao = (id) => (id === "cima4-corte" ? lerJson("./cima4-corte.json") : id.startsWith("cima") ? null : JSON.parse(git("show", `42702a83:bancada/pistas-estresse/${id}.json`).toString("utf8")));

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    base: { type: "string", default: "d0b95eca" },
    cand: { type: "string", default: "615d0538" },
    pista: { type: "string", default: "cima1" },
    dpr: { type: "string", default: "1" },
    viewport: { type: "string", default: "1280x800" },
    controles: { type: "boolean", default: false },
    ciclo: { type: "boolean", default: false },
    grande: { type: "boolean", default: false },
  },
});
assert(saida, "uso: node camada-ja.mjs <saida.jsonl> --base <sha> --cand <sha> --pista <id> --dpr <1|2>");
const dpr = +o.dpr;
const anotar = (x) => appendFileSync(saida, JSON.stringify({ pista: o.pista, dpr, base: o.base, cand: o.cand, ...x }) + "\n");

const SONDA_EDITOR = `
window.f195 = {
  abrir(def) { abrirDefinicao(def); document.getElementById("ed-atalhos").hidden = true; },
  defAtual() { return JSON.parse(JSON.stringify({ nome: rascunho.nome, tema: rascunho.tema, modo: "cima", blocos: rascunho.blocos, jogo: rascunho.jogo, checkpoints: checkpointsNoMundo() })); },
  bandeira() {
    rascunho.checkpoints = [];
    const f = rascunho.blocos.find((b) => b.tipo.startsWith("final")), l = f ? infoDe(f.id).caixa : null;
    const d = (b) => { const c = infoDe(b.id).caixa; return l ? Math.hypot(c.x1 - l.x1, c.y1 - l.y1) : 0; };
    const ordem = rascunho.blocos.filter((b) => !/^(comeco|final)/.test(b.tipo) && infoDe(b.id)).sort((a, b) => d(a) - d(b));
    for (const b of ordem) {
      const q = pontoDaBandeiraNaPeca(b.id);
      if (!q || pecaComChaoEm(...q) === null) continue;
      const c = infoDe(b.id).caixa; cam.zoom = 0.3; cam.x = (c.x1 + c.x2) / 2; cam.y = (c.y1 + c.y2) / 2;
      soltarBandeira(...paraTela(...q));
      if (checkpointsNoMundo().length) return [b.id, b.tipo];
    }
    return null;
  },
  semBandeira() { rascunho.checkpoints = []; },
};
`;

function lerLado(ref, modo = "normal") {
  const m = new Map();
  for (const nome of git("ls-tree", "-r", "--full-tree", "--name-only", ref).toString().split("\n").filter((n) => MIME[extname(n)] && !n.startsWith("bancada/"))) {
    let corpo = git("show", `${ref}:${nome}`);
    if (nome.endsWith(".js")) {
      let t = corpo.toString("utf8");
      if (nome === "editor.js") {
        // Instrumenta contagem de montagens de camada (idêntica em todos os lados, 0 efeito visual)
        const alvo = "const [chao, gc] = fazer(), [paredes, gp] = fazer();";
        assert.equal(t.split(alvo).length, 2, `editor.js (${ref}): marcador de montagem não único`);
        t = t.replace(alvo, `${alvo} window.__f195_montagens = (window.__f195_montagens || 0) + 1;`);
        t += SONDA_EDITOR;
      }
      if (nome === "externo.js") {
        // Registra se o último desenharSimples usou camada pronta
        const alvoC = "if (camadas) { ctx.drawImage(camadas.chao, camadas.x, camadas.y, camadas.w, camadas.h);";
        assert.equal(t.split(alvoC).length, 2, `externo.js (${ref}): marcador camadas não único`);
        t = t.replace(alvoC, `window.__f195_ultimaCamada = Boolean(camadas); ${alvoC}`);
        if (modo === "Q") {
          // Controle Q: espera pulada TAMBÉM na queda (remove a guarda if (!ja))
          const alvoQ = "if (!ja) { ja = true; c(p, paleta, tema, zoom, dpr, agora - ESPERA_DA_CAMADA - 1, ...r); }";
          assert.equal(t.split(alvoQ).length, 2, `externo.js (${ref}): marcador controle Q não encontrado`);
          t = t.replace(alvoQ, "c(p, paleta, tema, zoom, dpr, agora - ESPERA_DA_CAMADA - 1, ...r);");
        }
        if (modo === "X") {
          // Controle X: 1 pixel plantado ao final de desenharSimples
          const alvoX = "for (const [b, x, y] of voando) {";
          assert.equal(t.split(alvoX).length, 2, `externo.js (${ref}): marcador controle X não encontrado`);
          t = t.replace(alvoX, `{ ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.fillStyle = "#ff00ff"; ctx.fillRect(100, 100, 1, 1); ctx.restore(); } ${alvoX}`);
        }
      }
      corpo = Buffer.from(t);
    }
    m.set(nome, corpo);
  }
  return m;
}

async function servir(lados) {
  const arvores = {}, capturas = new Map();
  const fab = {
    V: () => lerLado(o.base, "normal"),
    V2: () => arvores.V,
    C: () => lerLado(o.cand, "normal"),
    Q: () => lerLado(o.cand, "Q"),
    X: () => lerLado(o.cand, "X"),
  };
  for (const l of lados) arvores[l] = fab[l]();
  const s = createServer((req, res) => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/rgba" && req.method === "POST") {
      const pedacos = [];
      req.on("data", (c) => pedacos.push(c));
      req.on("end", () => {
        capturas.set(url.searchParams.get("k"), {
          w: +url.searchParams.get("w"),
          h: +url.searchParams.get("h"),
          buf: Buffer.concat(pedacos),
        });
        res.writeHead(200).end("ok");
      });
      return;
    }
    if (url.pathname === "/favicon.ico") { res.writeHead(204).end(); return; }
    const [, lado, ...resto] = decodeURIComponent(url.pathname).split("/");
    const nome = resto.join("/") || "index.html";
    const corpo = arvores[lado]?.get(nome);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return { origem: `http://127.0.0.1:${s.address().port}`, capturas, fechar: () => { s.closeAllConnections(); s.close(); } };
}

function compararRgba(a, b) {
  assert(a && b, "captura ausente");
  if (a.w !== b.w || a.h !== b.h) return { n: -1, total: a.w * a.h, maior: -1 };
  const total = a.w * a.h, pa = a.buf, pb = b.buf;
  let n = 0, maior = 0;
  const hist = { 1: 0, 2: 0, 3: 0, mais: 0 };
  for (let i = 0; i < pa.length; i += 4) {
    const dr = Math.abs(pa[i] - pb[i]);
    const dg = Math.abs(pa[i + 1] - pb[i + 1]);
    const db = Math.abs(pa[i + 2] - pb[i + 2]);
    const da = Math.abs(pa[i + 3] - pb[i + 3]);
    const m = Math.max(dr, dg, db, da);
    if (m > 0) {
      n++;
      if (m > maior) maior = m;
      if (m === 1) hist[1]++;
      else if (m === 2) hist[2]++;
      else if (m === 3) hist[3]++;
      else hist.mais++;
    }
  }
  return { n, total, pct: +(100 * n / total).toFixed(4), maior, hist };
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
  F.quadro = (ms = 16) => { F.agora += ms; F.quadros++; for (const [id, [quando, f]] of [...F.esperas]) if (quando <= F.agora && F.esperas.delete(id)) f(); const l = [...F.fila.values()]; F.fila.clear(); for (const f of l) f(F.agora); };
  F.rodar = async (n = 1, ms = 16) => { for (let i = 0; i < n; i++) { F.quadro(ms); if (window.testeDoEditor?.quadroPendente) await window.testeDoEditor.quadroPendente; } await F.pintar(); };
  let s = 123456789; Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
window.__f195_ler = async (chave) => {
  const tela = document.getElementById("teste-tela");
  const c = document.createElement("canvas"); c.width = tela.width; c.height = tela.height;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(tela, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  const cores = new Set();
  for (let i = 0; i < d.length; i += 4004) cores.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
  if (cores.size < 3) throw new Error("tela vazia em " + chave);
  const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", d))].map((x) => x.toString(16).padStart(2, "0")).join("").slice(0, 16);
  await fetch("/rgba?k=" + encodeURIComponent(chave) + "&w=" + c.width + "&h=" + c.height, { method: "POST", body: d });
  const sim = window.testeDoEditor?.sim;
  let ass = null;
  if (sim) {
    if (sim.bolinhas?.[0]?.corpo) ass = (await import("./fisica.js")).assinatura(sim);
    else {
      const v = new Float64Array(sim.bolinhas.length * 3); let i = 0;
      for (const b of sim.bolinhas) { v[i++] = b.x; v[i++] = b.y; v[i++] = b.g || 0; }
      ass = [...new Uint8Array(await crypto.subtle.digest("SHA-256", v))].slice(0, 8).map((x) => x.toString(16).padStart(2, "0")).join("");
    }
  }
  return { hash, montagens: window.__f195_montagens || 0, usouCamada: !!window.__f195_ultimaCamada, passos: sim?.passos ?? -1, ass, agora: F.agora, tela: [c.width, c.height] };
};
`;

const [vw, vh] = o.viewport.split("x").map(Number);
async function abrirLado(b, srv, lado, pistaDef, pistaId) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: dpr });
  const erros = [];
  await ctx.addInitScript(ANTES);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(e.message));
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => window.f195, null, { polling: 50 });
  await page.evaluate(async ([def, id]) => {
    await document.fonts.ready;
    window.f195.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]);
    await F.rodar(2, 200);
  }, [pistaDef, pistaId]);
  return { page, ctx, erros };
}

async function abrirTeste(page) {
  await page.evaluate(() => {
    window.__f195_m0 = window.__f195_montagens || 0;
    document.getElementById("ed-testar").click();
  });
  await page.waitForFunction(() => window.testeDoEditor?.sim, null, { polling: 25, timeout: 60000 });
}

// ---------- BLOCO 1: Janela 0..400 ms + 2ª abertura (sem queda) ----------
async function rodarJanela(b, srv, lado, pistaDef, pistaId, tambemPosePos150 = false) {
  const { page, ctx, erros } = await abrirLado(b, srv, lado, pistaDef, pistaId);
  try {
    await abrirTeste(page);
    const r = await page.evaluate(async (lado) => {
      const out = {};
      const cap = async (nome) => {
        const x = await window.__f195_ler(`${lado}:${nome}`);
        x.mRel = x.montagens - window.__f195_m0;
        out[nome] = x;
      };
      // q1: dt_desde_q1 = 0 ms (< 150 ms)
      await F.rodar(1, 16); await cap("antes_q1");
      // Larga no q2 e anda até dt_desde_q1 = 64 ms (< 150 ms)
      document.getElementById("teste-largar").click();
      await F.rodar(4, 16); await cap("antes_q5");
      // Ainda 6 ms antes da borda: dt_desde_q1 = 144 ms (< 150 ms)
      await F.rodar(5, 16); await cap("antes_144");
      // Exatamente na borda de 150 ms: dt_desde_q1 = 150 ms (>= 150 ms)
      await F.rodar(1, 6); await cap("depois_150");
      await F.rodar(7, 16); await cap("depois_262");
      await F.rodar(9, 16); await cap("depois_406");
      // 2ª abertura: voltar ao editor e clicar Testar de novo
      document.getElementById("teste-voltar").click();
      await F.rodar(2, 16);
      return out;
    }, lado);
    await abrirTeste(page);
    const r2 = await page.evaluate(async (lado) => {
      const out = {};
      const cap = async (nome) => {
        const x = await window.__f195_ler(`${lado}:${nome}`);
        x.mRel = x.montagens - window.__f195_m0;
        out[nome] = x;
      };
      await F.rodar(1, 16); await cap("ab2_antes_q1");
      await F.rodar(10, 16); await cap("ab2_depois_160");
      return out;
    }, lado);
    Object.assign(r, r2);
    assert.equal(erros.length, 0, `${lado} erros: ${erros.join("; ")}`);

    // Para a base (V): obtém a imagem que a base mostra DEPOIS dos 150 ms na EXATA pose de antes_q1 e antes_q5
    if (tambemPosePos150) {
      for (const alvo of ["antes_q1", "antes_q5"]) {
        const p2 = await abrirLado(b, srv, lado, pistaDef, pistaId);
        try {
          await abrirTeste(p2.page);
          r[`${alvo}_basePos150`] = await p2.page.evaluate(async ([lado, alvo]) => {
            await F.rodar(1, 16);
            if (alvo === "antes_q5") {
              document.getElementById("teste-largar").click();
              await F.rodar(4, 16);
            }
            // Pausa a física na pose exata, salta +200 ms para a base montar a camada, volta o relógio para a pose exata e redesenha
            const tPose = F.agora;
            const t = window.testeDoEditor;
            const eraPausado = t.pausado;
            t.pausado = true;
            await F.rodar(1, 200);   // agora = tPose + 200: base monta a camada!
            F.agora = tPose;
            t.ultimo = tPose;
            await F.rodar(1, 0);     // redesenha na pose exata tPose com a camada já montada!
            t.pausado = eraPausado;
            const x = await window.__f195_ler(`${lado}:${alvo}_basePos150`);
            x.mRel = x.montagens - window.__f195_m0;
            return x;
          }, [lado, alvo]);
        } finally { await p2.ctx.close(); }
      }
    }
    return r;
  } finally { await ctx.close(); }
}

// ---------- BLOCO 2: Queda de vários blocos em sequência (Provas 1, 3 e 4) ----------
async function rodarQuedas(b, srv, lado, pistaDef, pistaId) {
  const { page, ctx, erros } = await abrirLado(b, srv, lado, pistaDef, pistaId);
  try {
    await abrirTeste(page);
    const r = await page.evaluate(async (lado) => {
      const Fmod = await import("./fisica.js");
      const Bmod = await import("./blocos.js");
      const out = { porQueda: [] };
      const cap = async (nome) => {
        const x = await window.__f195_ler(`${lado}:${nome}`);
        x.mRel = x.montagens - window.__f195_m0;
        out[nome] = x;
      };
      // Espera 200 ms na abertura (ambas com camada pronta = 1 montagem)
      document.getElementById("teste-largar").click();
      await F.rodar(13, 16);   // dt = 208 ms
      await cap("antes_queda");

      // Escolhe 4 blocos livres (não começo, não final) para derrubar em sequência a cada 32 ms (< 150 ms)
      const defBase = window.f195.defAtual();
      const livres = defBase.blocos.filter((b) => !/^(comeco|final|arco)/.test(b.tipo));
      const cair = livres.slice(0, Math.min(4, livres.length)).map((b) => b.id);
      if (cair.length < 3) throw new Error("poucos blocos livres para queda: " + cair.length);

      let restantes = [...defBase.blocos];
      for (let i = 0; i < cair.length; i++) {
        const id = cair[i];
        if (!window.testeDoEditor.motor) Fmod.derrubarBlocos(window.testeDoEditor.sim, new Set([id]));
        restantes = restantes.filter((b) => b.id !== id);
        const novaDef = { ...defBase, blocos: restantes };
        const novaAnalise = Bmod.montarPista(novaDef, { quantas: 1000 });
        window.testeDoEditor.def = novaDef;
        window.testeDoEditor.pista = novaAnalise.pista;
        await F.rodar(2, 16);   // 32 ms entre quedas (< 150 ms)
        out.porQueda.push({
          queda: i + 1,
          id,
          mRel: (window.__f195_montagens || 0) - window.__f195_m0,
          usouCamada: !!window.__f195_ultimaCamada,
        });
      }
      // Logo após a última queda (dt_desde_ultima = 32 ms < 150 ms)
      await cap("durante_queda");
      // Depois de 150 ms da última queda (+176 ms = 11 quadros de 16 ms)
      await F.rodar(11, 16);
      await cap("depois_queda");
      return out;
    }, lado);
    assert.equal(erros.length, 0, `${lado} quedas erros: ${erros.join("; ")}`);
    return r;
  } finally { await ctx.close(); }
}

// ---------- BLOCO 3: Pista grande demais (Prova 5) ----------
async function rodarGrandeDemais(b, srv, lado, pistaDef, pistaId) {
  const { page, ctx, erros } = await abrirLado(b, srv, lado, pistaDef, pistaId);
  try {
    await abrirTeste(page);
    const r = await page.evaluate(async (lado) => {
      // Zoom de perto na 1ª bolinha (W, H > 2048 desde o 1º quadro, fábrica devolve null)
      const b0 = window.testeDoEditor.sim.bolinhas[0];
      Object.assign(window.testeDoEditor.cam, { x: b0.x, y: b0.y, zoom: 1.0 });
      const out = {};
      const cap = async (nome) => {
        const x = await window.__f195_ler(`${lado}:${nome}`);
        x.mRel = x.montagens - window.__f195_m0;
        out[nome] = x;
      };
      await F.rodar(1, 16); await cap("grande_antes");
      await F.rodar(12, 16); await cap("grande_depois");
      return out;
    }, lado);
    assert.equal(erros.length, 0, `${lado} grande erros: ${erros.join("; ")}`);
    return r;
  } finally { await ctx.close(); }
}

// ---------- BLOCO 4: Ciclo de vida (Recomeçar, 2D<->3D, Checkpoint, Zoom, contextrestored) ----------
async function rodarCiclo(b, srv, lado, pistaDef, pistaId) {
  const { page, ctx, erros } = await abrirLado(b, srv, lado, pistaDef, pistaId);
  try {
    const res = {};
    // 1) Recomeçar antes de 150 ms e depois de 150 ms
    await abrirTeste(page);
    res.recomecar = await page.evaluate(async (lado) => {
      await F.rodar(1, 16);
      const mAntes = (window.__f195_montagens || 0) - window.__f195_m0, cAntes = !!window.__f195_ultimaCamada;
      document.getElementById("teste-recomecar").click();
      await F.rodar(1, 16);
      const mRecAntes = (window.__f195_montagens || 0) - window.__f195_m0, cRecAntes = !!window.__f195_ultimaCamada;
      await F.rodar(11, 16);   // >= 150 ms
      const mPos = (window.__f195_montagens || 0) - window.__f195_m0, cPos = !!window.__f195_ultimaCamada;
      document.getElementById("teste-recomecar").click();
      await F.rodar(2, 16);
      const mRecPos = (window.__f195_montagens || 0) - window.__f195_m0, cRecPos = !!window.__f195_ultimaCamada;
      const foto = await window.__f195_ler(`${lado}:ciclo_recomecar`);
      return { mAntes, cAntes, mRecAntes, cRecAntes, mPos, cPos, mRecPos, cRecPos, foto };
    }, lado);

    // 2) Trocar 2D -> 3D -> 2D, e abrir em 3D -> trocar para 2D
    res.modos = await page.evaluate(async (lado) => {
      const m0 = window.__f195_montagens || 0;
      document.querySelector('[data-modo="3d"]').click();
      await F.rodar(2, 16);
      const foto3d = await window.__f195_ler(`${lado}:ciclo_3d`);
      document.querySelector('[data-modo="simples"]').click();
      await F.rodar(1, 16);
      const mVolta2d = (window.__f195_montagens || 0) - m0, cVolta2d = !!window.__f195_ultimaCamada;
      const foto2d = await window.__f195_ler(`${lado}:ciclo_2d_volta`);

      // Agora volta ao editor com 3D escolhido, reabre Testar (em 3D), depois troca para 2D
      document.querySelector('[data-modo="3d"]').click();
      await F.rodar(1, 16);
      document.getElementById("teste-voltar").click();
      await F.rodar(2, 16);
      const mAb3d0 = window.__f195_montagens || 0;
      document.getElementById("ed-testar").click();
      await F.rodar(2, 16);
      const mEm3d = (window.__f195_montagens || 0) - mAb3d0;
      document.querySelector('[data-modo="simples"]').click();
      await F.rodar(1, 16);
      const mTroca2dQ1 = (window.__f195_montagens || 0) - mAb3d0, cTroca2dQ1 = !!window.__f195_ultimaCamada;
      await F.rodar(11, 16);
      const mTroca2dPos = (window.__f195_montagens || 0) - mAb3d0, cTroca2dPos = !!window.__f195_ultimaCamada;
      const fotoPos = await window.__f195_ler(`${lado}:ciclo_3d_para_2d_pos`);
      return { mVolta2d, cVolta2d, mEm3d, mTroca2dQ1, cTroca2dQ1, mTroca2dPos, cTroca2dPos, foto3d, foto2d, fotoPos };
    }, lado);

    // 3) Zoom cruzando potência de 2 (antes de 150 ms e depois de 150 ms)
    res.zoom = await page.evaluate(async (lado) => {
      document.getElementById("teste-voltar").click();
      await F.rodar(2, 16);
      window.__f195_m0 = window.__f195_montagens || 0;
      document.getElementById("ed-testar").click();
      await F.rodar(1, 16);
      const z0 = window.testeDoEditor.cam.zoom;
      const mQ1 = (window.__f195_montagens || 0) - window.__f195_m0;
      // Reduz zoom pela metade (cruza fronteira de potência de 2 para baixo, continua cabendo em 2048)
      window.testeDoEditor.cam.zoom = z0 * 0.45;
      await F.rodar(1, 16);
      const mZoomAntes = (window.__f195_montagens || 0) - window.__f195_m0, cZoomAntes = !!window.__f195_ultimaCamada;
      await F.rodar(11, 16);
      const mZoomPos = (window.__f195_montagens || 0) - window.__f195_m0, cZoomPos = !!window.__f195_ultimaCamada;
      const foto1 = await window.__f195_ler(`${lado}:ciclo_zoom_pos1`);
      // Novo zoom depois de 150 ms
      window.testeDoEditor.cam.zoom = z0;
      await F.rodar(1, 16);
      const mZoomPos2 = (window.__f195_montagens || 0) - window.__f195_m0, cZoomPos2 = !!window.__f195_ultimaCamada;
      const foto2 = await window.__f195_ler(`${lado}:ciclo_zoom_pos2`);
      return { z0, mQ1, mZoomAntes, cZoomAntes, mZoomPos, cZoomPos, mZoomPos2, cZoomPos2, foto1, foto2 };
    }, lado);

    // 4) Restauração do contexto (contextrestored imediato + setTimeout 1000 ms)
    res.contextrestored = await page.evaluate(async (lado) => {
      const m0 = window.__f195_montagens || 0;
      document.getElementById("teste-tela").dispatchEvent(new Event("contextrestored"));
      await F.rodar(1, 16);
      const mImedQ1 = (window.__f195_montagens || 0) - m0, cImedQ1 = !!window.__f195_ultimaCamada;
      await F.rodar(11, 16);   // +176 ms (>= 150 ms)
      const mImedPos = (window.__f195_montagens || 0) - m0, cImedPos = !!window.__f195_ultimaCamada;
      const foto1 = await window.__f195_ler(`${lado}:ciclo_ctx_1`);
      // Avança para disparar o setTimeout(refazer, 1000) (faltam ~808 ms)
      await F.rodar(1, 850);
      const m1sQ1 = (window.__f195_montagens || 0) - m0, c1sQ1 = !!window.__f195_ultimaCamada;
      await F.rodar(11, 16);
      const m1sPos = (window.__f195_montagens || 0) - m0, c1sPos = !!window.__f195_ultimaCamada;
      const foto2 = await window.__f195_ler(`${lado}:ciclo_ctx_2`);
      return { mImedQ1, cImedQ1, mImedPos, cImedPos, m1sQ1, c1sQ1, m1sPos, c1sPos, foto1, foto2 };
    }, lado);

    // 5) Checkpoint (coloca bandeira no editor, abre Testar, depois troca checkpoint)
    res.checkpoint = await page.evaluate(async (lado) => {
      document.getElementById("teste-voltar").click();
      await F.rodar(2, 16);
      const b = window.f195.bandeira();
      if (!b) return { semBandeira: true };
      await F.rodar(2, 16);
      window.__f195_m0 = window.__f195_montagens || 0;
      document.getElementById("ed-testar").click();
      await F.rodar(1, 16);
      const mAbQ1 = (window.__f195_montagens || 0) - window.__f195_m0, cAbQ1 = !!window.__f195_ultimaCamada, zAb = window.testeDoEditor.cam.zoom;
      await F.rodar(11, 16);
      const mAbPos = (window.__f195_montagens || 0) - window.__f195_m0, cAbPos = !!window.__f195_ultimaCamada;
      const fotoCp = await window.__f195_ler(`${lado}:ciclo_cp_pos`);
      // Troca para Início (simulando clique na bandeira: muda teste.comeco e chama recomecar(true) — mesma câmera e pista)
      window.testeDoEditor.comeco = -1;
      document.getElementById("teste-recomecar").click();
      await F.rodar(1, 16);
      const mTrocaQ1 = (window.__f195_montagens || 0) - window.__f195_m0, cTrocaQ1 = !!window.__f195_ultimaCamada;
      const fotoTroca = await window.__f195_ler(`${lado}:ciclo_cp_troca`);
      return { bandeira: b, zAb, mAbQ1, cAbQ1, mAbPos, cAbPos, mTrocaQ1, cTrocaQ1, fotoCp, fotoTroca };
    }, lado);

    assert.equal(erros.length, 0, `${lado} ciclo erros: ${erros.join("; ")}`);
    return res;
  } finally { await ctx.close(); }
}

const lados = o.controles ? ["V", "V2", "C", "Q", "X"] : ["V", "C"];
const srv = await servir(lados);
const { b, info } = await chrome();
const pistaDef = definicao(o.pista);

try {
  // 1. Janela 0..400 ms + 2ª abertura
  const jan = {};
  for (const l of (o.controles ? ["V", "V2", "C", "X"] : ["V", "C"])) {
    jan[l] = await rodarJanela(b, srv, l, pistaDef, o.pista, l === "V");
  }
  const compJan = {
    antes_q1_vs_V_pos150: compararRgba(srv.capturas.get("C:antes_q1"), srv.capturas.get("V:antes_q1_basePos150")),
    antes_q5_vs_V_pos150: compararRgba(srv.capturas.get("C:antes_q5"), srv.capturas.get("V:antes_q5_basePos150")),
    antes_q1_vs_V_vetor: compararRgba(srv.capturas.get("C:antes_q1"), srv.capturas.get("V:antes_q1")),
    antes_q5_vs_V_vetor: compararRgba(srv.capturas.get("C:antes_q5"), srv.capturas.get("V:antes_q5")),
    antes_144_vs_V_vetor: compararRgba(srv.capturas.get("C:antes_144"), srv.capturas.get("V:antes_144")),
    depois_150: compararRgba(srv.capturas.get("C:depois_150"), srv.capturas.get("V:depois_150")),
    depois_262: compararRgba(srv.capturas.get("C:depois_262"), srv.capturas.get("V:depois_262")),
    depois_406: compararRgba(srv.capturas.get("C:depois_406"), srv.capturas.get("V:depois_406")),
    ab2_antes_vs_V_vetor: compararRgba(srv.capturas.get("C:ab2_antes_q1"), srv.capturas.get("V:ab2_antes_q1")),
    ab2_depois_160: compararRgba(srv.capturas.get("C:ab2_depois_160"), srv.capturas.get("V:ab2_depois_160")),
  };
  const fisicaIgual = ["antes_q1", "antes_q5", "antes_144", "depois_150", "depois_262", "depois_406", "ab2_depois_160"].every((k) => jan.C[k].ass === jan.V[k].ass);
  let controlesJan = null;
  if (o.controles) {
    const v2Max = Math.max(...["antes_q1", "antes_q5", "antes_144", "depois_150", "depois_262", "depois_406", "ab2_depois_160"].map((k) => compararRgba(srv.capturas.get(`V2:${k}`), srv.capturas.get(`V:${k}`)).n));
    const xMin = Math.min(...["depois_150", "depois_262", "depois_406", "ab2_depois_160"].map((k) => compararRgba(srv.capturas.get(`X:${k}`), srv.capturas.get(`V:${k}`)).n));
    controlesJan = { v2Max, xMin, xAcusou: xMin > 0, v2Limpo: v2Max === 0 };
  }
  const janOk = compJan.antes_q1_vs_V_pos150.n === 0 && compJan.antes_q5_vs_V_pos150.n === 0 &&
    compJan.depois_150.n === 0 && compJan.depois_262.n === 0 && compJan.depois_406.n === 0 &&
    compJan.ab2_depois_160.n === 0 && fisicaIgual &&
    (!controlesJan || (controlesJan.v2Limpo && controlesJan.xAcusou));
  anotar({ tipo: "janela", info, jan, compJan, fisicaIgual, controlesJan, ok: janOk });
  console.log(`[janela ${o.pista} dpr=${dpr} ${o.base}->${o.cand}] ok=${janOk} preVsPos150=(${compJan.antes_q1_vs_V_pos150.n},${compJan.antes_q5_vs_V_pos150.n}) preVsVetor=(q1 n=${compJan.antes_q1_vs_V_vetor.n} max=${compJan.antes_q1_vs_V_vetor.maior}, q5 n=${compJan.antes_q5_vs_V_vetor.n} max=${compJan.antes_q5_vs_V_vetor.maior}) pos150=(${compJan.depois_150.n},${compJan.depois_262.n},${compJan.depois_406.n}) ab2=${compJan.ab2_depois_160.n} mV=${jan.V.antes_q1.mRel}->${jan.V.depois_150.mRel} mC=${jan.C.antes_q1.mRel}->${jan.C.depois_150.mRel} ab2C=${jan.C.ab2_antes_q1.mRel}`);

  // 2. Queda de blocos em sequência (Provas 1 com queda, 3 e 4)
  const quedas = {};
  for (const l of (o.controles ? ["V", "C", "Q", "X"] : ["V", "C"])) {
    quedas[l] = await rodarQuedas(b, srv, l, pistaDef, o.pista);
  }
  const compQueda = {
    antes_queda: compararRgba(srv.capturas.get("C:antes_queda"), srv.capturas.get("V:antes_queda")),
    durante_queda: compararRgba(srv.capturas.get("C:durante_queda"), srv.capturas.get("V:durante_queda")),
    depois_queda: compararRgba(srv.capturas.get("C:depois_queda"), srv.capturas.get("V:depois_queda")),
    montagensV: quedas.V.depois_queda.mRel,
    montagensC: quedas.C.depois_queda.mRel,
    montagensDuranteV: quedas.V.durante_queda.mRel,
    montagensDuranteC: quedas.C.durante_queda.mRel,
    fisicaIgual: quedas.C.depois_queda.ass === quedas.V.depois_queda.ass,
  };
  let controlesQueda = null;
  if (o.controles) {
    const qImgDurante = compararRgba(srv.capturas.get("Q:durante_queda"), srv.capturas.get("V:durante_queda"));
    const xImgDepois = compararRgba(srv.capturas.get("X:depois_queda"), srv.capturas.get("V:depois_queda"));
    controlesQueda = {
      montagensQ: quedas.Q.depois_queda.mRel,
      montagensDuranteQ: quedas.Q.durante_queda.mRel,
      qImgDurante,
      qAcusouMontagens: quedas.Q.depois_queda.mRel > quedas.V.depois_queda.mRel,
      qAcusouImagemDurante: qImgDurante.n > 0,
      xAcusou: xImgDepois.n > 0,
    };
  }
  const quedaOk = compQueda.antes_queda.n === 0 && compQueda.durante_queda.n === 0 && compQueda.depois_queda.n === 0 &&
    compQueda.montagensC === compQueda.montagensV && compQueda.montagensDuranteC === compQueda.montagensDuranteV &&
    compQueda.fisicaIgual &&
    (!controlesQueda || ((compQueda.montagensV === 0 || controlesQueda.qAcusouMontagens) && controlesQueda.xAcusou));
  anotar({ tipo: "quedas", quedas, compQueda, controlesQueda, ok: quedaOk });
  console.log(`[quedas ${o.pista} dpr=${dpr}] ok=${quedaOk} imgs=(${compQueda.antes_queda.n},${compQueda.durante_queda.n},${compQueda.depois_queda.n}) mV=${compQueda.montagensV} mC=${compQueda.montagensC}` + (controlesQueda ? ` mQ=${controlesQueda.montagensQ} qImgDurante=${controlesQueda.qImgDurante.n}` : ""));

  // 3. Pista grande demais (Prova 5)
  if (o.grande) {
    const gr = {};
    for (const l of ["V", "C"]) gr[l] = await rodarGrandeDemais(b, srv, l, pistaDef, o.pista);
    const compGr = {
      antes: compararRgba(srv.capturas.get("C:grande_antes"), srv.capturas.get("V:grande_antes")),
      depois: compararRgba(srv.capturas.get("C:grande_depois"), srv.capturas.get("V:grande_depois")),
      mV: gr.V.grande_depois.mRel, mC: gr.C.grande_depois.mRel,
      usouV: gr.V.grande_depois.usouCamada, usouC: gr.C.grande_depois.usouCamada,
    };
    const grOk = compGr.antes.n === 0 && compGr.depois.n === 0 && compGr.mV === 0 && compGr.mC === 0 && !compGr.usouV && !compGr.usouC;
    anotar({ tipo: "grande_demais", gr, compGr, ok: grOk });
    console.log(`[grande ${o.pista} dpr=${dpr}] ok=${grOk} antes=${compGr.antes.n} depois=${compGr.depois.n} mV=${compGr.mV} mC=${compGr.mC}`);
  }

  // 4. Ciclo de vida (Recomeçar, 2D<->3D, Zoom, contextrestored, Checkpoint)
  if (o.ciclo) {
    const ci = {};
    for (const l of ["V", "C"]) ci[l] = await rodarCiclo(b, srv, l, pistaDef, o.pista);
    const compCi = {
      recomecar: compararRgba(srv.capturas.get("C:ciclo_recomecar"), srv.capturas.get("V:ciclo_recomecar")),
      modo3d: compararRgba(srv.capturas.get("C:ciclo_3d"), srv.capturas.get("V:ciclo_3d")),
      volta2d: compararRgba(srv.capturas.get("C:ciclo_2d_volta"), srv.capturas.get("V:ciclo_2d_volta")),
      de3dPara2dPos: compararRgba(srv.capturas.get("C:ciclo_3d_para_2d_pos"), srv.capturas.get("V:ciclo_3d_para_2d_pos")),
      zoomPos1: compararRgba(srv.capturas.get("C:ciclo_zoom_pos1"), srv.capturas.get("V:ciclo_zoom_pos1")),
      zoomPos2: compararRgba(srv.capturas.get("C:ciclo_zoom_pos2"), srv.capturas.get("V:ciclo_zoom_pos2")),
      ctx1: compararRgba(srv.capturas.get("C:ciclo_ctx_1"), srv.capturas.get("V:ciclo_ctx_1")),
      ctx2: compararRgba(srv.capturas.get("C:ciclo_ctx_2"), srv.capturas.get("V:ciclo_ctx_2")),
      cpPos: ci.V.checkpoint.semBandeira ? { n: 0 } : compararRgba(srv.capturas.get("C:ciclo_cp_pos"), srv.capturas.get("V:ciclo_cp_pos")),
      cpTroca: ci.V.checkpoint.semBandeira ? { n: 0 } : compararRgba(srv.capturas.get("C:ciclo_cp_troca"), srv.capturas.get("V:ciclo_cp_troca")),
    };
    const ciOk = Object.values(compCi).every((x) => x.n === 0);
    anotar({ tipo: "ciclo", ci, compCi, ok: ciOk });
    console.log(`[ciclo ${o.pista} dpr=${dpr}] ok=${ciOk} diffs=${JSON.stringify(Object.fromEntries(Object.entries(compCi).map(([k, v]) => [k, v.n])))}`);
  }
} finally {
  await b.close();
  srv.fechar();
}
