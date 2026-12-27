// Z206 — Diagnóstico WebKit (padrão webkit-diag-pausa) nas 15 cenas exatas da W202:
// Reproduz o fluxo EXATO de gude-imagem.mjs e gude-uso.mjs para todas as 15 cenas que
// divergiram em RGBA com ?worker=1 no WebKit 27.2, comparando:
//   Va, Vb  = v3.0 pura (4c7ba5b6) sem pausa extra
//   VTa,VTb = v3.0 pura (4c7ba5b6) com pausa assíncrona setTimeout(25) antes de F.quadro
//   Wa, Wb  = candidata (70f84389) com ?worker=1
//   Wp      = controle plantado: candidata com ?worker=1 + 1 pixel alterado fora do padrão (640,400)
// Em todas as 15 cenas:
//   - verifica se cada hash SHA-256 de W aparece em V ∪ VT (todosWNaPura)
//   - verifica que o controle plantado Wp é acusado como NÃO vindo da v3.0 (todosWNaPura === false)
//   - compara estado completo e física por Object.is (bolinhas, rotores, caixas, bumpers,
//     botoes, portas, barreiras, pedacos, chegaram, sairam, passos, tempo, acumulado, cam, assinatura)
//
// Uso: node bancada/z206/gude-diag-15.mjs <saida.json> [--n 6] [--nctrl 2] [--fluxos cima4-corte,freio-e-barreira,freio-barreira-queda,uso] [--salvar-png /tmp/gude-z206-png]
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { diferenca } from "../w202/gude-png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, apertar, clicar, foto,
  git, lerLado, load1, longe, MIME, mouseDown, mouseMove, mouseUp,
  preencherCampo, rodar, soltarTecla, tecla,
} from "../w202/gude-comum.mjs";
import { createServer } from "node:http";
import { extname } from "node:path";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    n: { type: "string", default: "6" },
    nctrl: { type: "string", default: "2" },
    fluxos: { type: "string", default: "freio-barreira-queda,cima4-corte,freio-e-barreira,uso" },
    "salvar-png": { type: "string", default: "" },
  },
});
if (!saida) throw new Error("uso: node gude-diag-15.mjs <saida.json> [--n 6] [--nctrl 2] [--fluxos ...]");
const N = +o.n;
const NCTRL = +o.nctrl;
const FLUXOS = o.fluxos.split(",").map((s) => s.trim()).filter(Boolean);
const DIR_PNG = o["salvar-png"];
if (DIR_PNG) mkdirSync(DIR_PNG, { recursive: true });

const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

const PAUSA_ASYNC = `
{
  const orig = F.quadro;
  const stReal = window.setTimeout.bind(window);
  F.quadro = async (ms) => {
    await new Promise((ok) => stReal(ok, 25));
    return orig(ms);
  };
}
`;

// Controle plantado K: altera EXATAMENTE 1 pixel em (640, 400) fora de qualquer padrão natural
// da v3.0, usando diferença com rgb(5,5,5) (sempre altera todos os canais por 1..5 sem ler o canvas
// e sem mudar 1 bit da física/estado).
const CONTROLE_PX = [640, 400];
function lerLadoComControleK(ref, opts) {
  const m = lerLado(ref, opts);
  const orig = m.get("externo.js").toString("utf8");
  const ancora = `  desenharBandeirasDoTeste(sim, dpr, cam);`;
  assert.equal(orig.split(ancora).length, 2, "âncora do controle K ausente em externo.js");
  const patch =
    `  desenharBandeirasDoTeste(sim, dpr, cam);\n` +
    `  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = "difference"; ` +
    `ctx.fillStyle = "rgb(5,5,5)"; ctx.fillRect(${CONTROLE_PX[0]}, ${CONTROLE_PX[1]}, 1, 1); ctx.restore();`;
  m.set("externo.js", Buffer.from(orig.replace(ancora, patch)));
  return m;
}

async function servirZ206() {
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

// Captura estado e física completos (serializando -0 e NaN com fidelidade para Object.is)
async function lerFisicaCompleta(page) {
  return page.evaluate(async () => {
    const t = window.testeDoEditor;
    const s = t.sim;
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
    const rotores = (s.rotores || []).flatMap((r) => [enc(r.angulo), enc(r.anterior)]);
    const caixas = (s.caixas || []).map((c) => enc(c.quebrou ?? null));
    const bumpers = (s.bumpers || []).map((u) => enc(u.batida));
    const botoes = (s.botoes || []).map((b) => enc(b.apertado ?? null));
    const portas = (s.portas || []).flatMap((p) => [enc(p.inicio ?? null), enc(p.parou ?? null), enc(p.deslize), enc(p.anterior)]);
    const barreiras = (s.barreiras || []).map((q) => ({
      caiu: !!q.caiu,
      batidas: (q.batidas || []).map((bt) => [bt.passo, bt.lado]),
    }));
    const pedacos = (s.pedacos || [])
      .filter((p) => s.passos - (p.caiu ?? p.sumiu ?? s.passos) < 40)
      .map((p) => [!!p.corpo, enc(p.x), enc(p.y), enc(p.ax), enc(p.ay), enc(p.g), enc(p.inicio ?? null), enc(p.cai ?? null), enc(p.caiu ?? null), enc(p.sumiu ?? null)]);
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
      chegaram: (s.chegaram || []).map((b) => [b.id, enc(b.chegada), enc(b.tempo)]),
      sairam: (s.sairam || []).map((b) => b.id),
      bolinhas,
      rotores,
      caixas,
      bumpers,
      botoes,
      portas,
      barreiras,
      pedacos,
    };
  });
}

function compararObjectIs(a, b) {
  let difEscalares = 0;
  const camposDif = [];
  for (const k of [
    "quadros", "passos", "tempo", "tempoDaLargada", "largou", "porteira",
    "acumulado", "ultimo", "modo", "pausado", "velocidade", "lenta", "acabou", "hashFisica",
  ]) {
    if (!Object.is(a[k], b[k])) { difEscalares++; camposDif.push(k); }
  }
  const camIgual = Object.is(a.cam.x, b.cam.x) && Object.is(a.cam.y, b.cam.y) && Object.is(a.cam.zoom, b.cam.zoom);
  if (!camIgual) camposDif.push("cam");
  const contarArr = (x, y) => {
    if (x.length !== y.length) return Math.max(x.length, y.length);
    let d = 0;
    for (let i = 0; i < x.length; i++) {
      if (Array.isArray(x[i]) || Array.isArray(y[i])) {
        if (JSON.stringify(x[i]) !== JSON.stringify(y[i])) d++;
      } else if (!Object.is(x[i], y[i])) d++;
    }
    return d;
  };
  const difBolinhas = contarArr(a.bolinhas, b.bolinhas);
  const difRotores = contarArr(a.rotores, b.rotores);
  const difCaixas = contarArr(a.caixas, b.caixas);
  const difBumpers = contarArr(a.bumpers, b.bumpers);
  const difBotoes = contarArr(a.botoes, b.botoes);
  const difPortas = contarArr(a.portas, b.portas);
  const difBarreiras = JSON.stringify(a.barreiras) === JSON.stringify(b.barreiras) ? 0 : 1;
  const difPedacos = JSON.stringify(a.pedacos) === JSON.stringify(b.pedacos) ? 0 : 1;
  const difChegaram = JSON.stringify(a.chegaram) === JSON.stringify(b.chegaram) ? 0 : 1;
  const difSairam = JSON.stringify(a.sairam) === JSON.stringify(b.sairam) ? 0 : 1;
  const totalDif =
    difEscalares + (camIgual ? 0 : 1) + difBolinhas + difRotores + difCaixas +
    difBumpers + difBotoes + difPortas + difBarreiras + difPedacos + difChegaram + difSairam;
  return {
    igual: totalDif === 0,
    totalDif,
    camposDif,
    passos: a.passos,
    hashFisica: a.hashFisica,
    cam: a.cam,
    difBolinhas,
    difRotores,
    difCaixas,
    difBumpers,
    difBotoes,
    difPortas,
    difBarreiras,
    difPedacos,
    difChegaram,
    difSairam,
  };
}

// Alvos exatos das 15 cenas por fluxo
const ALVOS = {
  "freio-barreira-queda": new Set(["largada, 2D"]),
  "cima4-corte": new Set(["largada, 3D", "logo depois de largar, 3D", "meio, 3D", "recomecado, 3D"]),
  "freio-e-barreira": new Set([
    "largada, 2D",
    "largada, 3D",
    "logo depois de largar, 3D",
    "freio pegadas no piche, 3D",
    "barreira batendo, 3D",
    "barreira batendo, 3D de perto",
    "meio-fim, 3D",
    "zoom teste 3D medio",
    "recomecado, 3D",
  ]),
  "uso": new Set(["15 testar velocidade 8x"]),
};

// Reproduz o fluxo EXATO de gude-imagem.mjs (cenaTestar) até a última cena alvo do fluxo,
// preservando TODAS as chamadas a foto() intermediárias (mesmos passos, dt, screenshots e flushes).
async function colherTestar(p, pista, usaWorker, capturarFisica) {
  const { page } = p;
  const alvos = ALVOS[pista];
  const fotosAlvo = [];
  const fisicas = {};
  const ler = (e, a) => page.evaluate(e, a);

  const f = async (nome) => {
    const tmp = [];
    await foto(p, nome, tmp);
    if (alvos.has(nome)) {
      fotosAlvo.push(tmp[0]);
      if (capturarFisica) fisicas[nome] = await lerFisicaCompleta(page);
    }
  };

  const abrirTeste = async () => {
    await clicar(p, "#ed-testar");
    await page.waitForFunction(
      () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled,
      null,
      { polling: 50, timeout: 60000 }
    );
    await mouseMove(p, longe);
    await rodar(page, 2);
    const temMotor = await ler(() => !!window.testeDoEditor.motor);
    exigir(temMotor === usaWorker, `motor esperado=${usaWorker}, obtido=${temMotor}`);
  };
  const modo = async (m) => {
    await clicar(p, `[data-modo="${m}"]`);
    await mouseMove(p, longe);
    await rodar(page, 1);
  };
  const ate = async (passos, chegaram = 1e9) => {
    for (;;) {
      const r = await ler(([a, b]) => F.ate(a, b), [passos, chegaram]);
      if (r[0] >= passos || r[1] >= chegaram) return r;
    }
  };
  const momento = async (nome, foco = null, pararEm = null) => {
    await f(`${nome}, 2D`);
    if (pararEm === `${nome}, 2D`) return true;
    await modo("3d");
    await f(`${nome}, 3D`);
    if (pararEm === `${nome}, 3D`) return true;
    await ler((alvo) => {
      const t = testeDoEditor;
      F.cam = { ...t.cam };
      if (alvo) { Object.assign(t.cam, alvo); return; }
      const v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1];
      if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.85 });
    }, foco);
    await f(`${nome}, 3D de perto`);
    if (pararEm === `${nome}, 3D de perto`) return true;
    await modo("simples");
    await f(`${nome}, 2D de perto`);
    await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
    return false;
  };

  await abrirPista(page, pista);
  await abrirTeste();
  if (pista === "freio-barreira-queda") {
    await momento("largada", null, "largada, 2D");
    return { fotos: fotosAlvo, fisicas };
  }

  await momento("largada");
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await rodar(page, 45);
  exigir(await ler(() => testeDoEditor.sim.largou), "não largou");
  await momento("logo depois de largar");

  if (pista === "freio-e-barreira") {
    await ate(220);
    await momento("freio pegadas no piche", { x: 640, y: 0, zoom: 1.0 });
    await ate(420);
    await momento("barreira batendo", { x: 1120, y: 0, zoom: 1.0 });
    await ate(900);
    await momento("meio-fim");
  } else {
    await ate(1800);
    await momento("meio");
  }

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
  await page.waitForFunction(
    () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled && window.testeDoEditor.sim.passos === 0,
    null,
    { polling: 50, timeout: 60000 }
  );
  await rodar(page, 3);
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await ate(180);
  await momento("recomecado", null, "recomecado, 3D");
  return { fotos: fotosAlvo, fisicas };
}

// Reproduz o fluxo EXATO de gude-uso.mjs até "15 testar velocidade 8x"
async function colherUso(p, usaWorker, capturarFisica) {
  const { page } = p;
  const alvos = ALVOS.uso;
  const fotosAlvo = [];
  const fisicas = {};
  const ler = (e, a) => page.evaluate(e, a);
  const f = async (nome) => {
    const tmp = [];
    await foto(p, nome, tmp);
    if (alvos.has(nome)) {
      fotosAlvo.push(tmp[0]);
      if (capturarFisica) fisicas[nome] = await lerFisicaCompleta(page);
    }
  };

  const puxarDaBiblioteca = async (grupo, tipo, destino) => {
    await clicar(p, `.ed-aba[data-grupo="${grupo}"]`);
    await rodar(page, 1);
    const q = await page.evaluate((t) => {
      const el = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === t);
      if (!el) throw new Error("peça não visível na biblioteca: " + t);
      el.scrollIntoView({ block: "nearest", inline: "nearest" });
      const r = el.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    }, tipo);
    await mouseDown(p, q);
    for (let k = 1; k <= 8; k++) {
      await mouseMove(p, [q[0] + ((destino[0] - q[0]) * k) / 8, q[1] + ((destino[1] - q[1]) * k) / 8]);
      await rodar(page, 1);
    }
    await mouseUp(p, destino);
    await mouseMove(p, longe);
    await rodar(page, 2);
  };
  const arrastarPeca = async (id, dx, dy) => {
    const p0 = await page.evaluate((id) => v300.pegavel(id), id);
    await mouseMove(p, p0); await rodar(page, 1);
    await mouseDown(p, p0);
    for (let k = 1; k <= 5; k++) {
      await mouseMove(p, [p0[0] + (dx * k) / 5, p0[1] + (dy * k) / 5]);
      await rodar(page, 1);
    }
    await mouseUp(p, [p0[0] + dx, p0[1] + dy]);
    await mouseMove(p, longe);
    await rodar(page, 2);
  };

  await abrirPista(page, "freio-e-barreira");
  await mouseMove(p, longe);
  await f("01 pista freio-e-barreira aberta");

  await puxarDaBiblioteca("Soltos", "freio", [560, 260]);
  await puxarDaBiblioteca("Peças", "barreira", [740, 260]);
  await puxarDaBiblioteca("Soltos", "botao", [520, 420]);
  await puxarDaBiblioteca("Peças", "portal", [720, 420]);
  await f("02 pecas puxadas da biblioteca");

  await tecla(p, "a");
  const idReta = await ler(() => v300.blocos().find((b) => b.tipo === "reta").id);
  await ler(() => v300.verTudo());
  await tecla(p, "a");
  await arrastarPeca(idReta, 40, 25);
  await f("03 apos 1o arrasto com freio e barreira");
  await arrastarPeca(idReta, -35, 30);
  await f("04 apos 2o arrasto seguido com freio e barreira");

  const idFreio = await ler(() => v300.escolherPorTipo("freio", 0.45));
  await arrastarPeca(idFreio, 30, -20);
  const p0 = await ler((id) => v300.pegavel(id), idFreio);
  await mouseDown(p, p0);
  await mouseMove(p, [p0[0] + 25, p0[1] + 15]); await rodar(page, 1);
  await tecla(p, "z");
  await mouseUp(p, [p0[0] + 25, p0[1] + 15]);
  await mouseMove(p, longe); await rodar(page, 2);
  await f("05 freio arrastado 2x e Ctrl+Z durante arrasto");

  await ler(() => v300.escolherPorTipo("porta", 0.35));
  await tecla(p, "c"); await tecla(p, "v");
  await f("06 copiou porta (trouxe botao)");

  await ler(() => v300.escolherPorTipo("portal_saida", 0.35));
  await tecla(p, "c"); await tecla(p, "v");
  await f("07 copiou portal rosa (trouxe azul)");

  const parFB = await ler(() => [
    v300.blocos().find((b) => b.tipo === "freio").id,
    v300.blocos().find((b) => b.tipo === "barreira").id,
  ]);
  await ler((ids) => v300.escolherIds(ids, 0.35), parFB);
  await tecla(p, "c"); await tecla(p, "v");
  await f("08 copiou par freio+barreira");

  await ler(() => v300.escolherPorTipo("freio", 0.4));
  await apertar(p, "ArrowRight", 11);
  await f("09 seta segurada");
  await soltarTecla(p, "ArrowRight");
  await apertar(p, "z", 11); await soltarTecla(p, "z");
  await apertar(p, "y", 5); await soltarTecla(p, "y");
  await f("10 Ctrl+Z e Ctrl+Y segurados");

  await clicar(p, "#ed-tema");
  const outroTema = await ler(() =>
    [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).dataset.tema
  );
  await clicar(p, `#ed-temas button[data-tema="${outroTema}"]`);
  await clicar(p, "#ed-tema");
  await mouseMove(p, longe);
  await f("11 tema trocado");

  await abrirPista(page, "freio-e-barreira");
  await mouseMove(p, longe);
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  await f("12 gerar codigo bloqueado antes do teste");
  await clicar(p, "#falta-testar-voltar");
  await rodar(page, 2);

  const esperarTestePronto = async () => {
    await page.waitForFunction(
      () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled,
      null,
      { polling: 50, timeout: 60000 }
    );
    await mouseMove(p, longe);
    await rodar(page, 2);
    exigir((await ler(() => !!window.testeDoEditor.motor)) === usaWorker, "worker mismatch");
  };
  const correrAteAcabar = async (maxQuadros = 400) => {
    for (let k = 0; k < maxQuadros; k++) {
      const acabou = await ler(async () => {
        await F.quadro(1000 / 60);
        return !!testeDoEditor.acabou;
      });
      if (acabou) break;
    }
    await ler(() => F.pintar());
  };

  await ler(() => v300.bandeira());
  await clicar(p, "#ed-testar");
  await esperarTestePronto();
  await clicar(p, '[data-velocidade="8"]');
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await ler(async () => { for (let k = 0; k < 120 && testeDoEditor.sim.chegaram.length + testeDoEditor.sim.sairam.length < testeDoEditor.sim.bolinhas.length; k++) await F.quadro(1000 / 60); await F.pintar(); });
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);
  await ler(() => v300.semBandeira());
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);
  await clicar(p, "#falta-testar-voltar");
  await rodar(page, 2);

  await clicar(p, "#ed-testar");
  await esperarTestePronto();
  await ler(() => {
    const inp = document.getElementById("teste-quantas");
    inp.value = "50";
    inp.dispatchEvent(new Event("input", { bubbles: true }));
    inp.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await clicar(p, "#teste-recomecar");
  await page.waitForFunction(
    () => window.testeDoEditor?.sim?.bolinhas.length === 50 && !document.getElementById("teste-largar").disabled,
    null,
    { polling: 50, timeout: 60000 }
  );
  await clicar(p, '[data-velocidade="8"]');
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await correrAteAcabar(600);
  await f("13 teste 50 bolinhas acabou sem liberar");
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);
  await clicar(p, "#ed-salvar");
  await rodar(page, 2);

  await clicar(p, "#falta-testar-ok");
  await esperarTestePronto();
  await clicar(p, "#teste-largar");
  await mouseMove(p, longe);
  await clicar(p, '[data-velocidade="1"]');
  await rodar(page, 15);
  await clicar(p, '[data-velocidade="2"]');
  await rodar(page, 15);
  await f("14 testar velocidade 2x");
  await tecla(p, "3");
  await rodar(page, 15);
  await clicar(p, '[data-velocidade="8"]');
  await rodar(page, 15);
  await f("15 testar velocidade 8x");
  return { fotos: fotosAlvo, fisicas };
}

async function rodarUma(b, srv, fluxo, lado, query, initExtra, capturarFisica) {
  const usaWorker = query.includes("worker=1");
  const p = await abrirPagina(b, srv, lado, { dpr: 1, query, initExtra });
  try {
    return fluxo === "uso"
      ? await colherUso(p, usaWorker, capturarFisica)
      : await colherTestar(p, fluxo, usaWorker, capturarFisica);
  } finally {
    await p.ctx.close();
  }
}

const srv = await servirZ206();
const { b, info } = await abrirNavegador("webkit");
const out = {
  prova: "z206-webkit-diag-15",
  base: BASE.slice(0, 8),
  candidata: CAND.slice(0, 8),
  controlePlanta: { pixel: CONTROLE_PX, operacao: "difference rgb(5,5,5) 1x1 em externo.js" },
  ...info,
  repeticoes: N,
  repeticoesControle: NCTRL,
  load1Inicio: load1(),
  fluxos: {},
};

try {
  for (const fluxo of FLUXOS) {
    const t0 = Date.now();
    const grupos = { Va: [], Vb: [], VTa: [], VTb: [], Wa: [], Wb: [], Wp: [] };
    let fisV = null, fisVT = null, fisW = null, fisWp = null;

    for (let k = 0; k < N; k++) {
      // Rodamos em pares de 2 contextos por vez (como na W202) para não sobrecarregar o contêiner
      const pares = [
        [["Va", "V", "", ""], ["Vb", "V", "", ""]],
        [["VTa", "V", "", PAUSA_ASYNC], ["VTb", "V", "", PAUSA_ASYNC]],
        [["Wa", "W", "?worker=1", ""], ["Wb", "W", "?worker=1", ""]],
      ];
      for (const par of pares) {
        const res = await Promise.all(par.map(([chave, lado, query, initExtra]) =>
          rodarUma(b, srv, fluxo, lado, query, initExtra, k === 0 && (chave === "Va" || chave === "VTa" || chave === "Wa"))
        ));
        for (let idx = 0; idx < par.length; idx++) {
          const chave = par[idx][0];
          grupos[chave].push(res[idx].fotos);
          if (k === 0) {
            if (chave === "Va") fisV = res[idx].fisicas;
            if (chave === "VTa") fisVT = res[idx].fisicas;
            if (chave === "Wa") fisW = res[idx].fisicas;
          }
        }
      }
      if (k < NCTRL) {
        const rCtrl = await rodarUma(b, srv, fluxo, "Wp", "?worker=1", "", k === 0);
        grupos.Wp.push(rCtrl.fotos);
        if (k === 0) fisWp = rCtrl.fisicas;
      }
    }

    const cenas = [];
    const nCenas = grupos.Va[0].length;
    for (let c = 0; c < nCenas; c++) {
      const nome = grupos.Va[0][c].nome;
      const cmp = (A, B, m = Math.min(A.length, B.length)) => {
        let difImg = 0, difEst = 0, maxPx = 0, maxCanal = 0;
        const exemplos = [];
        for (let k = 0; k < m; k++) {
          const a = A[k][c], bb = B[k][c];
          if (a.estado !== bb.estado) difEst++;
          if (a.sha !== bb.sha) {
            const d = diferenca(a.png, bb.png, 20);
            if (d.n > 0) {
              difImg++;
              if (d.n > maxPx) maxPx = d.n;
              if (d.maior > maxCanal) maxCanal = d.maior;
              if (exemplos.length < 2) exemplos.push({ par: k, ...d });
            }
          }
        }
        return { difImg, difEst, total: m, maxPx, maxCanal, exemplos };
      };

      const shasV = [...new Set([...grupos.Va, ...grupos.Vb].map((x) => x[c].sha))];
      const shasVT = [...new Set([...grupos.VTa, ...grupos.VTb].map((x) => x[c].sha))];
      const shasW = [...new Set([...grupos.Wa, ...grupos.Wb].map((x) => x[c].sha))];
      const shasWp = [...new Set(grupos.Wp.map((x) => x[c].sha))];
      const pura = new Set([...shasV, ...shasVT]);

      const todosWNaPura = shasW.every((h) => pura.has(h));
      const todosWpNaPura = shasWp.every((h) => pura.has(h));
      const controleAcusado = shasWp.every((h) => !pura.has(h));

      // Para o controle plantado, calcula menor distância de pixels contra qualquer quadro da v3.0 pura (V ∪ VT)
      const todosPuros = [...grupos.Va, ...grupos.Vb, ...grupos.VTa, ...grupos.VTb].map((x) => x[c]);
      const purosUnicos = [...new Map(todosPuros.map((x) => [x.sha, x])).values()];
      let menorDifCtrl = null;
      for (const pu of purosUnicos) {
        const d = diferenca(pu.png, grupos.Wp[0][c].png, 10);
        if (!menorDifCtrl || d.n < menorDifCtrl.n) menorDifCtrl = { shaPura: pu.sha, ...d };
      }

      // Se houver algum hash de W fora da pura, calcula também a menor diferença contra V ∪ VT
      const hashesWFora = [];
      for (const h of shasW) {
        if (pura.has(h)) continue;
        const exemploW = [...grupos.Wa, ...grupos.Wb].map((x) => x[c]).find((x) => x.sha === h);
        let melhor = null;
        for (const pu of purosUnicos) {
          const d = diferenca(pu.png, exemploW.png, 20);
          if (!melhor || d.n < melhor.n) melhor = { shaPura: pu.sha, shaW: h, ...d };
        }
        hashesWFora.push(melhor);
      }

      if (DIR_PNG) {
        const slug = `${fluxo}__${nome}`.replace(/[^a-zA-Z0-9_-]+/g, "_");
        writeFileSync(join(DIR_PNG, `${slug}__V.png`), grupos.Va[0][c].png);
        writeFileSync(join(DIR_PNG, `${slug}__VT.png`), grupos.VTa[0][c].png);
        writeFileSync(join(DIR_PNG, `${slug}__W.png`), grupos.Wa[0][c].png);
        if (hashesWFora.length) {
          const exW = [...grupos.Wa, ...grupos.Wb].map((x) => x[c]).find((x) => x.sha === hashesWFora[0].shaW);
          writeFileSync(join(DIR_PNG, `${slug}__W_fora.png`), exW.png);
        }
      }

      cenas.push({
        nome,
        shasV,
        shasVT,
        shasW,
        shasWp,
        todosWNaPura,
        hashesWFora,
        controle: {
          todosWpNaPura,
          acusado: controleAcusado,
          menorDifContraPura: menorDifCtrl,
          fisicaIgualV: compararObjectIs(fisV[nome], fisWp[nome]).igual,
        },
        fisicaObjectIs: {
          V_vs_W: compararObjectIs(fisV[nome], fisW[nome]),
          V_vs_VT: compararObjectIs(fisV[nome], fisVT[nome]),
        },
        VV: cmp(grupos.Va, grupos.Vb),
        VTVT: cmp(grupos.VTa, grupos.VTb),
        WW: cmp(grupos.Wa, grupos.Wb),
        V_VT: cmp(grupos.Va, grupos.VTa),
        V_W: cmp(grupos.Va, grupos.Wa),
        VT_W: cmp(grupos.VTa, grupos.Wa),
        V_Wp: cmp(grupos.Va, grupos.Wp),
        W_Wp: cmp(grupos.Wa, grupos.Wp),
      });
    }

    const segundos = Math.round((Date.now() - t0) / 1000);
    out.fluxos[fluxo] = { segundos, cenas };
    console.log(`\n=== ${fluxo} (${segundos}s, load1=${load1()}) ===`);
    for (const c of cenas) {
      console.log(
        `  ${c.nome}: VV=${c.VV.difImg}/${N} V_VT=${c.V_VT.difImg}/${N}(${c.V_VT.maxPx}px) ` +
        `V_W=${c.V_W.difImg}/${N}(${c.V_W.maxPx}px) VT_W=${c.VT_W.difImg}/${N} ` +
        `WNaPura=${c.todosWNaPura} ctrlAcusado=${c.controle.acusado}(minPx=${c.controle.menorDifContraPura?.n}) ` +
        `ObjIs=${c.fisicaObjectIs.V_vs_W.igual}(dif=${c.fisicaObjectIs.V_vs_W.totalDif})`
      );
    }
  }
} finally {
  await b.close();
  srv.fechar();
}

out.load1Fim = load1();
writeFileSync(saida, JSON.stringify(out, null, 2) + "\n");
console.log("\nsalvo em:", saida);
