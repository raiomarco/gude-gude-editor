// Prova complementar (QUEDA + GRADE ADIADA): testa queda de blocos com a grade fina incompleta
// (lado N = sem folga de requestIdleCallback, só confirmação sob demanda) contra v3.0 pura (V),
// em 2D e 3D, na pista `freio-barreira-queda` (com quedas nos passos 360 e 500: freio + caixa +
// barreira caindo) e `tudo-caro`. Inclui controle plantado Z (célula corrompida na grade sob demanda)
// e X (1 pixel), ambos obrigatórios de acusar.
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./gude-png.mjs";
import {
  BASE, CAND, RELOGIO, abrirPista, chrome, clicar, foto, load1, mouse, rodar, servir,
} from "./gude-comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    pista: { type: "string", default: "freio-barreira-queda" },
    png: { type: "string", default: "" },
  },
});
if (!saida) throw new Error("uso: node gude-queda-grade.mjs <saida.jsonl> [--pista freio-barreira-queda]");

const longe = [3, 400];
const SEM_FOLGA = `window.requestIdleCallback = () => 1; window.cancelIdleCallback = () => {};`;

async function abrirLado(b, srv, lado, semFolga) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  const erros = [], console_ = [];
  await ctx.addInitScript(RELOGIO + (semFolga ? "\n" + SEM_FOLGA : ""));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => console_.push(`${m.type()}: ${m.text()}`.replaceAll(`${srv.origem}/${lado}/`, "")));
  await page.goto(`${srv.origem}/${lado}/index.html`, { waitUntil: "load" });
  await page.waitForFunction(() => window.v300, null, { polling: 50, timeout: 30000 });
  await page.evaluate(async () => { await document.fonts.ready; await F.rodar(2); });
  return { page, ctx, cdp: await ctx.newCDPSession(page), erros, console: console_ };
}

async function cena(p, l, pista) {
  const { page, cdp } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);

  await abrirPista(page, pista);
  await clicar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
  await mouse(cdp, "mouseMoved", longe);
  await rodar(page, 2);
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);

  const modo = async (m) => { await clicar(p, `[data-modo="${m}"]`); await mouse(cdp, "mouseMoved", longe); await rodar(page, 1); };

  let incompletaAntesDaQueda = false;
  if (pista === "freio-barreira-queda") {
    await ler(() => F.ateExato(220));
    incompletaAntesDaQueda = await ler(() => typeof testeDoEditor.sim.completarCelulas === "function");
    await ler(() => Object.assign(testeDoEditor.cam, { x: 640, y: 0, zoom: 0.95 }));
    await f("p220 freio 2D"); await modo("3d"); await f("p220 freio 3D"); await modo("simples");

    await ler(() => F.ateExato(360));
    await ler(async () => { const { derrubarBlocos } = await import("./fisica.js"); derrubarBlocos(testeDoEditor.sim, new Set([2, 3, 4])); });
    await ler(() => F.ateExato(390));
    await ler(() => Object.assign(testeDoEditor.cam, { x: 760, y: 0, zoom: 0.9 }));
    await f("p390 queda1 freio+caixa 2D"); await modo("3d"); await f("p390 queda1 freio+caixa 3D"); await modo("simples");

    await ler(() => F.ateExato(500));
    await ler(async () => { const { derrubarBlocos } = await import("./fisica.js"); derrubarBlocos(testeDoEditor.sim, new Set([5, 6])); });
    await ler(() => F.ateExato(530));
    await ler(() => Object.assign(testeDoEditor.cam, { x: 1120, y: 0, zoom: 0.95 }));
    await f("p530 queda2 barreira caindo 2D"); await modo("3d"); await f("p530 queda2 barreira caindo 3D"); await modo("simples");

    await ler(() => F.ateExato(620));
    await f("p620 apos barreira cair 2D"); await modo("3d"); await f("p620 apos barreira cair 3D");
  } else {
    // tudo-caro
    await ler(() => F.ateExato(300));
    incompletaAntesDaQueda = await ler(() => typeof testeDoEditor.sim.completarCelulas === "function");
    await f("p300 2D"); await modo("3d"); await f("p300 3D"); await modo("simples");
    await ler(async () => {
      const { derrubarBlocos } = await import("./fisica.js");
      const ids = testeDoEditor.pista.blocos.filter((b) => !/^(comeco|final)/.test(b.tipo)).slice(0, 4).map((b) => b.id);
      derrubarBlocos(testeDoEditor.sim, new Set(ids));
    });
    await ler(() => F.ateExato(450));
    await f("p450 apos queda 2D"); await modo("3d"); await f("p450 apos queda 3D");
  }
  const estadoGrade = await ler((incAntes) => ({
    passos: testeDoEditor.sim.passos,
    incompletaAntesDaQueda: incAntes,
    completarAindaAtivo: typeof testeDoEditor.sim.completarCelulas === "function",
    chegaram: testeDoEditor.sim.chegaram.length,
    sairam: testeDoEditor.sim.sairam.length,
  }), incompletaAntesDaQueda);
  return estadoGrade;
}

const specs = {
  V: { ref: BASE },
  V2: { ref: BASE },
  N: { ref: CAND },
  X: { ref: CAND },
  Z: { ref: CAND, mutantes: ["Z"] },
};
const srv = await servir(specs);
const { b, info } = await chrome();
const r = {};

try {
  const fim = await Promise.allSettled(
    Object.keys(specs).map(async (lado) => {
      const semFolga = lado === "N" || lado === "X" || lado === "Z";
      const p = await abrirLado(b, srv, lado, semFolga);
      p.plantar = lado === "X";
      const l = [];
      const dados = await cena(p, l, o.pista);
      r[lado] = { l, dados, console: p.console, erros: p.erros };
      await p.ctx.close();
    })
  );
  const ruinsRun = fim.filter((x) => x.status === "rejected").map((x) => x.reason.message);
  if (ruinsRun.length) throw new Error(ruinsRun.join("\n"));
} finally {
  await b.close();
  srv.fechar();
}

const V = r.V, N = r.N;
const c = {
  cenas: V.l.length, imagem: 0, estado: 0, ruidoImagem: 0, ruidoEstado: 0, pixel: 0,
  controleZ: { imagem: 0, estado: 0 },
  gradeIncompletaAntesDaQueda: N.dados.incompletaAntesDaQueda,
  gradeCompletaAposQueda: !N.dados.completarAindaAtivo,
};
const ruins = [];
if (o.png) mkdirSync(o.png, { recursive: true });
V.l.forEach((v, i) => {
  const q = (k) => r[k].l[i];
  const im = q("N").sha === v.sha || diferenca(v.png, q("N").png).n === 0;
  const es = q("N").estado === v.estado;
  const ri = q("V2").sha === v.sha || diferenca(v.png, q("V2").png).n === 0;
  const re = q("V2").estado === v.estado;
  const dp = diferenca(q("N").png, q("X").png);
  const dx = dp && dp.caixa && dp.caixa[0] <= 640 && dp.caixa[2] >= 640 && dp.caixa[1] <= 400 && dp.caixa[3] >= 400 ? dp.n : 0;
  const zi = q("Z").sha !== q("N").sha && diferenca(q("Z").png, q("N").png).n > 0;
  const ze = q("Z").estado !== q("N").estado;
  c.imagem += im; c.estado += es; c.ruidoImagem += ri; c.ruidoEstado += re; c.pixel += dx > 0;
  c.controleZ.imagem += zi; c.controleZ.estado += ze;
  if (!(im && es && ri && re && dx > 0)) {
    ruins.push({ nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VN: im ? null : diferenca(v.png, q("N").png) });
    if (o.png) for (const k of ["V", "N", "V2", "Z"]) writeFileSync(`${o.png}/queda-${o.pista}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
  }
});

const semErros = !N.erros.length && JSON.stringify(V.console) === JSON.stringify(N.console);
const passou = !ruins.length && semErros && c.gradeIncompletaAntesDaQueda && c.gradeCompletaAposQueda && (c.controleZ.imagem > 0 || c.controleZ.estado > 0);
appendFileSync(saida, JSON.stringify({ prova: "queda-grade", pista: o.pista, candidata: CAND.slice(0, 8), ...info, load1: load1(), resumo: c, ruins, semErros, passou }) + "\n");
console.log("queda-grade", o.pista, JSON.stringify(c), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins.slice(0, 3)) : "");
process.exitCode = passou ? 0 : 1;
