// Z206 — Diagnóstico focado em freio-e-barreira:
// 1. Confirma Object.is bit-a-bit (incluindo campos escalares de b.chegada: passo, vx, vy) em todas as 9 cenas
//    de freio-e-barreira (especialmente meio-fim, 3D e zoom teste 3D medio).
// 2. Testa v3.0 pura com 3 padrões de pausa assíncrona em "barreira batendo, 3D de perto":
//      V     = v3.0 pura sem pausa
//      VT25  = v3.0 pura com setTimeout(25) em todos os quadros
//      VT0   = v3.0 pura com setTimeout(0) em todos os quadros
//      VTwin = v3.0 pura com setTimeout(25) a cada 8 quadros (simulando janela do Worker)
//      W     = candidata com ?worker=1
//      Wp    = controle plantado (1 pixel em 640,400 fora do padrão)
// 3. Sonda de camada (canvas 2D toDataURL vs screenshot + ladrilhos offscreen) para separar
//    rasterização Cairo no canvas/ladrilho de composição de página do WebKit.
//
// Uso: node bancada/z206/gude-diag-foco.mjs <saida.json> [--n 3]
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname } from "node:path";
import { parseArgs } from "node:util";
import { diferenca } from "../w202/gude-png.mjs";
import {
  BASE, CAND, MIME, abrirNavegador, abrirPagina, abrirPista, clicar, foto,
  lerLado, load1, longe, mouseMove, rodar, sha,
} from "../w202/gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: { n: { type: "string", default: "3" } },
});
if (!saida) throw new Error("uso: node gude-diag-foco.mjs <saida.json> [--n 3]");
const N = +o.n;
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

const PAUSA = (ms, cada = 1) => `
{
  const orig = F.quadro;
  const stReal = window.setTimeout.bind(window);
  let idx = 0;
  F.quadro = async (dt) => {
    if ((idx++ % ${cada}) === 0) await new Promise((ok) => stReal(ok, ${ms}));
    return orig(dt);
  };
}
`;

const CONTROLE_PX = [640, 400];
function lerLadoComControleK(ref, opts) {
  const m = lerLado(ref, opts);
  const orig = m.get("externo.js").toString("utf8");
  const ancora = `  desenharBandeirasDoTeste(sim, dpr, cam);`;
  assert.equal(orig.split(ancora).length, 2, "âncora do controle K ausente");
  const patch =
    `  desenharBandeirasDoTeste(sim, dpr, cam);\n` +
    `  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "difference"; ` +
    `ctx.fillStyle = "rgb(5,5,5)"; ctx.fillRect(${CONTROLE_PX[0]}, ${CONTROLE_PX[1]}, 1, 1); ctx.restore();`;
  m.set("externo.js", Buffer.from(orig.replace(ancora, patch)));
  return m;
}

async function servirFoco() {
  const arvores = {
    V: lerLado(BASE, { sonda: true, sondaWorker: false }),
    W: lerLado(CAND, { sonda: true, sondaWorker: true }),
    Wp: lerLadoComControleK(CAND, { sonda: true, sondaWorker: true }),
  };
  const s = createServer((req, res) => {
    const caminho = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (caminho === "/favicon.ico") { res.writeHead(204).end(); return; }
    const [, lado, ...resto] = caminho.split("/");
    const nome = resto.join("/") || "index.html";
    const corpo = arvores[lado]?.get(nome);
    if (!corpo) { res.writeHead(404).end(); return; }
    res.writeHead(200, { "Content-Type": MIME[extname(nome)], "Cache-Control": "no-store" }).end(corpo);
  });
  await new Promise((ok) => s.listen(0, "127.0.0.1", ok));
  return {
    origem: `http://127.0.0.1:${s.address().port}`,
    fechar: () => { s.closeAllConnections(); s.close(); },
  };
}

async function lerFisicaCompleta(page) {
  return page.evaluate(async () => {
    const t = window.testeDoEditor, s = t.sim;
    const enc = (v) => (Object.is(v, -0) ? "-0" : Number.isNaN(v) ? "NaN" : v === Infinity ? "Inf" : v === -Infinity ? "-Inf" : v);
    const hashFisica = s._assinaturaSonda || (await import("./fisica.js")).assinatura(s);
    const bolinhas = [];
    for (const b of s.bolinhas) {
      bolinhas.push(
        b.id, enc(b.x), enc(b.y), enc(b.g), enc(b.ax), enc(b.ay), enc(b.ag),
        b.viva ? 1 : 0, b.chegou ? 1 : 0, b.noFreio ? 1 : 0, b.skin,
        b.chegada ? [enc(b.chegada.passo), enc(b.chegada.vx), enc(b.chegada.vy)] : null,
        enc(b.tempo ?? null),
        b.voo ? [enc(b.voo.x0), enc(b.voo.y0), enc(b.voo.vx), enc(b.voo.vy), enc(b.voo.inicio), enc(b.voo.duracao), !!b.voo.livre] : null,
        b.tubo ? [enc(b.tubo.inicio), enc(b.tubo.duracao)] : null,
        b.viva && b.quique && s.passos - b.quique.passo < 40 ? [enc(b.quique.passo), enc(b.quique.altura)] : null,
        b.viva && b.saiuDoCano !== undefined && s.passos - b.saiuDoCano < 15 ? b.saiuDoCano : null,
      );
    }
    return {
      quadros: F.quadros,
      passos: s.passos,
      tempo: enc(s.tempo),
      tempoDaLargada: enc(s.tempoDaLargada),
      largou: !!s.largou,
      porteira: !!s.porteira,
      acumulado: enc(t.acumulado),
      ultimo: enc(t.ultimo),
      modo: t.modo,
      pausado: !!t.pausado,
      velocidade: enc(t.velocidade),
      lenta: !!t.lenta,
      acabou: !!t.acabou,
      cam: { x: enc(t.cam.x), y: enc(t.cam.y), zoom: enc(t.cam.zoom) },
      hashFisica,
      chegaram: (s.chegaram || []).map((b) => [b.id, b.chegada ? [enc(b.chegada.passo), enc(b.chegada.vx), enc(b.chegada.vy)] : null, enc(b.tempo ?? null)]),
      sairam: (s.sairam || []).map((b) => b.id),
      bolinhas,
      rotores: (s.rotores || []).flatMap((r) => [enc(r.angulo), enc(r.anterior)]),
      caixas: (s.caixas || []).map((c) => enc(c.quebrou ?? null)),
      bumpers: (s.bumpers || []).map((u) => enc(u.batida)),
      botoes: (s.botoes || []).map((b) => enc(b.apertado ?? null)),
      portas: (s.portas || []).flatMap((p) => [enc(p.inicio ?? null), enc(p.parou ?? null), enc(p.deslize), enc(p.anterior)]),
      barreiras: (s.barreiras || []).map((q) => ({ caiu: !!q.caiu, batidas: (q.batidas || []).map((bt) => [bt.passo, bt.lado]) })),
      pedacos: (s.pedacos || [])
        .filter((p) => s.passos - (p.caiu ?? p.sumiu ?? s.passos) < 40)
        .map((p) => [!!p.corpo, enc(p.x), enc(p.y), enc(p.ax), enc(p.ay), enc(p.g), enc(p.inicio ?? null), enc(p.cai ?? null), enc(p.caiu ?? null), enc(p.sumiu ?? null)]),
    };
  });
}

function compararObjectIs(a, b) {
  let dif = 0;
  const camposDif = [];
  for (const k of ["quadros", "passos", "tempo", "tempoDaLargada", "largou", "porteira", "acumulado", "ultimo", "modo", "pausado", "velocidade", "lenta", "acabou", "hashFisica"]) {
    if (!Object.is(a[k], b[k])) { dif++; camposDif.push(k); }
  }
  if (!Object.is(a.cam.x, b.cam.x) || !Object.is(a.cam.y, b.cam.y) || !Object.is(a.cam.zoom, b.cam.zoom)) { dif++; camposDif.push("cam"); }
  const cmpArr = (x, y, nome) => {
    if (x.length !== y.length) { dif += Math.max(x.length, y.length); camposDif.push(nome); return; }
    let d = 0;
    for (let i = 0; i < x.length; i++) {
      if (Array.isArray(x[i]) || Array.isArray(y[i])) {
        if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) d++;
      } else if (!Object.is(x[i], y[i])) d++;
    }
    if (d > 0) { dif += d; camposDif.push(`${nome}:${d}`); }
  };
  cmpArr(a.bolinhas, b.bolinhas, "bolinhas");
  cmpArr(a.rotores, b.rotores, "rotores");
  cmpArr(a.caixas, b.caixas, "caixas");
  cmpArr(a.bumpers, b.bumpers, "bumpers");
  cmpArr(a.botoes, b.botoes, "botoes");
  cmpArr(a.portas, b.portas, "portas");
  for (const k of ["barreiras", "pedacos", "chegaram", "sairam"]) {
    if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) { dif++; camposDif.push(k); }
  }
  return { igual: dif === 0, totalDif: dif, camposDif, passos: a.passos, chegaram: a.chegaram.length, hashFisica: a.hashFisica };
}

const ALVOS = new Set([
  "largada, 2D",
  "largada, 3D",
  "barreira batendo, 3D de perto",
  "meio-fim, 3D",
  "zoom teste 3D medio",
  "recomecado, 3D",
]);

async function colherFB(p, usaWorker, capturarFisica, lerCanvasDepois = false) {
  const { page } = p;
  const fotos = [], fisicas = {}, canvases = {};
  const ler = (e, a) => page.evaluate(e, a);
  const f = async (nome) => {
    const tmp = [];
    await foto(p, nome, tmp);
    if (ALVOS.has(nome)) {
      fotos.push(tmp[0]);
      if (capturarFisica) fisicas[nome] = await lerFisicaCompleta(page);
      if (lerCanvasDepois) {
        const dataUrl = await ler(() => document.getElementById("teste-tela").toDataURL("image/png"));
        const ladrilhos = await ler(() => {
          const m = window.testeDoEditor?.desenho?.ladrilhos;
          if (!m) return null;
          const out = {};
          for (const [k, v] of m.entries()) {
            // Apenas ladrilhos que contêm o canto (1308, -94) ou todos os ativos (são poucos em freio-e-barreira)
            out[k] = v.canvas.toDataURL("image/png");
          }
          return out;
        });
        canvases[nome] = { tela: Buffer.from(dataUrl.split(",")[1], "base64"), ladrilhos };
      }
    }
  };
  const modo = async (m) => { await clicar(p, `[data-modo="${m}"]`); await mouseMove(p, longe); await rodar(page, 1); };
  const ate = async (passos) => { for (;;) { const r = await ler(([a]) => F.ate(a, 1e9), [passos]); if (r[0] >= passos) return r; } };
  const momento = async (nome, foco = null, pararEm = null) => {
    await f(`${nome}, 2D`);
    if (pararEm === `${nome}, 2D`) return;
    await modo("3d");
    await f(`${nome}, 3D`);
    if (pararEm === `${nome}, 3D`) return;
    await ler((alvo) => {
      const t = testeDoEditor; F.cam = { ...t.cam };
      if (alvo) { Object.assign(t.cam, alvo); return; }
      const v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1];
      if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.85 });
    }, foco);
    await f(`${nome}, 3D de perto`);
    await modo("simples");
    await f(`${nome}, 2D de perto`);
    await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
  };

  await abrirPista(page, "freio-e-barreira");
  await clicar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
  await mouseMove(p, longe);
  await rodar(page, 2);
  exigir((await ler(() => !!window.testeDoEditor.motor)) === usaWorker, "worker mismatch");

  await momento("largada");
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await rodar(page, 45);
  await momento("logo depois de largar");
  await ate(220);
  await momento("freio pegadas no piche", { x: 640, y: 0, zoom: 1.0 });
  await ate(420);
  await momento("barreira batendo", { x: 1120, y: 0, zoom: 1.0 });
  await ate(900);
  await momento("meio-fim");

  await ler(() => { F.camZ = { ...testeDoEditor.cam }; testeDoEditor.cam.zoom = 0.16; });
  await f("zoom teste 2D longe");
  await ler(() => { testeDoEditor.cam.zoom = 1.25; });
  await f("zoom teste 2D perto");
  await modo("3d");
  await f("zoom teste 3D perto");
  await ler(() => { testeDoEditor.cam.zoom = 0.42; });
  await f("zoom teste 3D medio");
  await ler(() => { testeDoEditor.cam.zoom = 1.25; });
  await f("zoom teste 3D entrando de novo");
  await modo("simples");
  await ler(() => { Object.assign(testeDoEditor.cam, F.camZ); });

  await clicar(p, "#teste-recomecar");
  await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled && window.testeDoEditor.sim.passos === 0, null, { polling: 50, timeout: 60000 });
  await rodar(page, 3);
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await ate(180);
  await momento("recomecado", null, "recomecado, 3D");
  return { fotos, fisicas, canvases };
}

const srv = await servirFoco();
const { b, info } = await abrirNavegador("webkit");
const out = { prova: "z206-webkit-foco-fb", base: BASE.slice(0, 8), candidata: CAND.slice(0, 8), ...info, repeticoes: N, load1Inicio: load1(), cenas: [], sondaCamada: {} };

try {
  const G = { V: [], VT25: [], VT0: [], VTwin: [], W: [], Wp: [] };
  let fisV = null, fisW = null, fisVT25 = null, fisWp = null;
  for (let k = 0; k < N; k++) {
    const pares = [
      [["V", "V", "", ""], ["VT25", "V", "", PAUSA(25, 1)]],
      [["VT0", "V", "", PAUSA(0, 1)], ["VTwin", "V", "", PAUSA(25, 8)]],
      [["W", "W", "?worker=1", ""], ["Wp", "Wp", "?worker=1", ""]],
    ];
    for (const par of pares) {
      const res = await Promise.all(par.map(async ([ch, lado, q, ext]) => {
        const p = await abrirPagina(b, srv, lado, { dpr: 1, query: q, initExtra: ext });
        try { return await colherFB(p, q.includes("worker=1"), k === 0 && ["V", "VT25", "W", "Wp"].includes(ch), false); }
        finally { await p.ctx.close(); }
      }));
      for (let i = 0; i < par.length; i++) {
        const ch = par[i][0];
        G[ch].push(res[i].fotos);
        if (k === 0) {
          if (ch === "V") fisV = res[i].fisicas;
          if (ch === "VT25") fisVT25 = res[i].fisicas;
          if (ch === "W") fisW = res[i].fisicas;
          if (ch === "Wp") fisWp = res[i].fisicas;
        }
      }
    }
  }

  for (let c = 0; c < G.V[0].length; c++) {
    const nome = G.V[0][c].nome;
    const shas = (ch) => [...new Set(G[ch].map((x) => x[c].sha))];
    const sV = shas("V"), sVT25 = shas("VT25"), sVT0 = shas("VT0"), sVTwin = shas("VTwin"), sW = shas("W"), sWp = shas("Wp");
    const puraTodos = new Set([...sV, ...sVT25, ...sVT0, ...sVTwin]);
    const todosWNaPura = sW.every((h) => puraTodos.has(h));
    const ctrlAcusado = sWp.every((h) => !puraTodos.has(h));
    const cmp1 = (chA, chB) => diferenca(G[chA][0][c].png, G[chB][0][c].png, 20);
    const item = {
      nome,
      shasV: sV, shasVT25: sVT25, shasVT0: sVT0, shasVTwin: sVTwin, shasW: sW, shasWp: sWp,
      todosWNaPura,
      ctrlAcusado,
      fisicaObjectIs: {
        V_vs_W: compararObjectIs(fisV[nome], fisW[nome]),
        V_vs_VT25: compararObjectIs(fisV[nome], fisVT25[nome]),
        V_vs_Wp: compararObjectIs(fisV[nome], fisWp[nome]),
      },
      dif_V_W: cmp1("V", "W"),
      dif_V_VT25: cmp1("V", "VT25"),
      dif_V_VT0: cmp1("V", "VT0"),
      dif_V_VTwin: cmp1("V", "VTwin"),
      dif_VT0_W: cmp1("VT0", "W"),
      dif_VTwin_W: cmp1("VTwin", "W"),
      dif_W_Wp: cmp1("W", "Wp"),
    };
    out.cenas.push(item);
    console.log(
      `${nome}: WNaPura=${todosWNaPura} ctrlAcusado=${ctrlAcusado} ObjIs=${item.fisicaObjectIs.V_vs_W.igual}(dif=${item.fisicaObjectIs.V_vs_W.totalDif},cheg=${item.fisicaObjectIs.V_vs_W.chegaram}) ` +
      `V_W=${item.dif_V_W.n}px V_VT25=${item.dif_V_VT25.n}px V_VT0=${item.dif_V_VT0.n}px V_VTwin=${item.dif_V_VTwin.n}px VT0_W=${item.dif_VT0_W.n}px VTwin_W=${item.dif_VTwin_W.n}px`
    );
  }

  // Sonda de camada (canvas 2D toDataURL + ladrilhos offscreen) em 1 corrida separada de V, VT25, W
  const camada = {};
  for (const [ch, lado, q, ext] of [["V", "V", "", ""], ["VT25", "V", "", PAUSA(25, 1)], ["W", "W", "?worker=1", ""]]) {
    const p = await abrirPagina(b, srv, lado, { dpr: 1, query: q, initExtra: ext });
    try { camada[ch] = await colherFB(p, q.includes("worker=1"), false, true); }
    finally { await p.ctx.close(); }
  }
  for (const nome of ["largada, 2D", "largada, 3D", "barreira batendo, 3D de perto", "zoom teste 3D medio"]) {
    const difTelaVW = diferenca(camada.V.canvases[nome].tela, camada.W.canvases[nome].tela, 20);
    const difTelaVVT = diferenca(camada.V.canvases[nome].tela, camada.VT25.canvases[nome].tela, 20);
    const difTelaVTW = diferenca(camada.VT25.canvases[nome].tela, camada.W.canvases[nome].tela, 20);
    const lV = camada.V.canvases[nome].ladrilhos || {};
    const lVT = camada.VT25.canvases[nome].ladrilhos || {};
    const lW = camada.W.canvases[nome].ladrilhos || {};
    const ladrilhosDif = [];
    for (const k of Object.keys(lV)) {
      const bV = Buffer.from(lV[k].split(",")[1], "base64");
      const bVT = lVT[k] ? Buffer.from(lVT[k].split(",")[1], "base64") : null;
      const bW = lW[k] ? Buffer.from(lW[k].split(",")[1], "base64") : null;
      const dVW = bW ? diferenca(bV, bW, 8) : null;
      const dVVT = bVT ? diferenca(bV, bVT, 8) : null;
      if ((dVW && dVW.n > 0) || (dVVT && dVVT.n > 0)) {
        ladrilhosDif.push({ chave: k, V_W: dVW, V_VT25: dVVT });
      }
    }
    out.sondaCamada[nome] = {
      telaCanvas: { V_W: difTelaVW, V_VT25: difTelaVVT, VT25_W: difTelaVTW },
      totalLadrilhos: Object.keys(lV).length,
      ladrilhosDif,
    };
    console.log(`[CAMADA] ${nome}: tela.toDataURL V_W=${difTelaVW.n}px V_VT25=${difTelaVVT.n}px VT25_W=${difTelaVTW.n}px | ladrilhosDif=${ladrilhosDif.length}/${Object.keys(lV).length}`);
  }
} finally {
  await b.close();
  srv.fechar();
}

out.load1Fim = load1();
writeFileSync(saida, JSON.stringify(out, null, 2) + "\n");
console.log("salvo em:", saida);
