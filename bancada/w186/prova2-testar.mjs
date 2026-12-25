// W186 Prova 2: Testar em 2D e 3D, Início e checkpoint, queda de blocos, Recomeçar, sair no meio.
// Confere assinatura da física no passo exato 420 (v2.97 vs candidata no mesmo navegador) e permite
// comparar com o Chrome (--so-420 --motor chromium).
// Controles: X (1 pixel plantado) e M (erro de física: turbo 1% mais forte).
// Uso: node bancada/w186/prova2-testar.mjs <saida.json> [--motor firefox] [--pista cima1] [--mutante] [--so-420] [--png <pasta>]
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca, gerarDiffPng } from "./png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, clicar,
  foto, lerLado, longe, rodar, servir,
} from "./comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    motor: { type: "string", default: "firefox" },
    pista: { type: "string", default: "cima1" },
    dpr: { type: "string", default: "1" },
    png: { type: "string", default: "" },
    mutante: { type: "boolean", default: false },
    "so-420": { type: "boolean", default: false },
  },
});

const dpr = +o.dpr;
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

async function medirPasso420(p) {
  const { page } = p;
  const ler = (e, a) => page.evaluate(e, a);
  await abrirPista(page, o.pista);
  await clicar(p, "#ed-testar");
  await page.waitForFunction(() => window.testeDoEditor?.sim, null, { polling: 50, timeout: 60000 });
  await page.mouse.move(...longe);
  await rodar(page, 2);
  await clicar(p, "#teste-largar");
  await page.mouse.move(...longe);
  await ler(() => F.ateExato(420));
  return await ler(async () => {
    const s = testeDoEditor.sim;
    const { assinatura } = await import("./fisica.js");
    return {
      passos: s.passos,
      semente: s.semente,
      tempoDaLargada: s.tempoDaLargada,
      chegaram: s.chegaram.length,
      sairam: s.sairam.length,
      assinatura: assinatura(s),
    };
  });
}

async function rodarTestar(p, l) {
  const { page } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);
  const marcos = {};

  const abrir = async () => {
    await clicar(p, "#ed-testar");
    await page.waitForFunction(() => window.testeDoEditor?.sim, null, { polling: 50, timeout: 60000 });
    await page.mouse.move(...longe);
    await rodar(page, 2);
  };
  const modo = async (m) => {
    await clicar(p, `[data-modo="${m}"]`);
    await page.mouse.move(...longe);
    await rodar(page, 1);
  };
  const ate = async (passos, chegaram) => {
    for (;;) {
      const r = await ler(([a, b]) => F.ate(a, b), [passos, chegaram ?? 1e9]);
      if (r[0] >= passos || r[1] >= (chegaram ?? 1e9)) return r;
    }
  };
  const momento = async (nome) => {
    marcos[nome] = await ler(async () => {
      const s = testeDoEditor.sim;
      const { assinatura } = await import("./fisica.js");
      return { passos: s.passos, chegaram: s.chegaram.length, sairam: s.sairam.length, assinatura: assinatura(s) };
    });
    await f(`${nome}, 2D`);
    await modo("3d");
    await f(`${nome}, 3D`);
    await ler(() => {
      const t = testeDoEditor;
      const v = t.sim.bolinhas.filter((b) => b.viva);
      const b = v[v.length >> 1];
      F.cam = { ...t.cam };
      if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.8 });
    });
    await f(`${nome}, 3D de perto`);
    await modo("simples");
    await f(`${nome}, 2D de perto`);
    await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
  };

  await abrirPista(page, o.pista);
  await abrir();
  await momento("largada");

  // Largar e cravar passo 420 exato
  await clicar(p, "#teste-largar");
  await page.mouse.move(...longe);
  await ler(() => F.ateExato(420));
  exigir(await ler(() => testeDoEditor.sim.largou), "não largou");
  const passo420 = await ler(async () => {
    const s = testeDoEditor.sim;
    const { assinatura } = await import("./fisica.js");
    return {
      passos: s.passos,
      semente: s.semente,
      tempoDaLargada: s.tempoDaLargada,
      chegaram: s.chegaram.length,
      sairam: s.sairam.length,
      assinatura: assinatura(s),
    };
  });
  exigir(passo420.passos === 420, `esperava passo 420, veio ${passo420.passos}`);
  await momento("passo 420");

  // Queda de blocos em cima da bolinha viva
  const blocoDerrubado = await ler(async () => {
    const { blocoEmbaixo, derrubarBlocos } = await import("./fisica.js");
    const s = testeDoEditor.sim;
    const alvo = s.bolinhas.find((b) => b.viva && !b.tubo) || s.bolinhas[0];
    const id = blocoEmbaixo(s, alvo.x, alvo.y);
    if (id != null) derrubarBlocos(s, new Set([id]));
    return id;
  });
  exigir(blocoDerrubado != null, "nenhum bloco encontrado embaixo da bolinha no passo 420");
  await ate(540);
  await momento("apos queda de blocos");

  // Pausa e retorno
  const pausar = () => ler(() => document.querySelector('[data-teste="pausar"]').click());
  await pausar();
  const passosPausa = await ler(() => testeDoEditor.sim.passos);
  await f("pausado");
  await rodar(page, 20);
  exigir((await ler(() => testeDoEditor.sim.passos)) === passosPausa && (await ler(() => testeDoEditor.pausado)), "andou pausado");
  await pausar();
  await rodar(page, 10);
  exigir((await ler(() => testeDoEditor.sim.passos)) > passosPausa, "não voltou da pausa");
  await f("de volta da pausa");

  // Recomeçar no meio e correr
  await clicar(p, "#teste-recomecar");
  await rodar(page, 3);
  await clicar(p, "#teste-largar");
  await page.mouse.move(...longe);
  await ate(240);
  await f("recomecado");

  // Sair no meio da corrida
  await clicar(p, "#teste-voltar");
  await rodar(page, 4);
  const aposSair = await ler(() => ({
    sim: !!window.testeDoEditor?.sim,
    rodando: !!window.testeDoEditor?.rodando,
    oculto: document.getElementById("teste-externo").hidden,
  }));
  exigir(!aposSair.sim && !aposSair.rodando && aposSair.oculto, `sair no meio deixou estado vivo: ${JSON.stringify(aposSair)}`);
  await f("saiu no meio para o editor");

  // Checkpoint (bandeira perto do Final)
  const bandeira = await ler(() => w186.bandeira());
  if (bandeira) {
    await f("bandeira no editor");
    await abrir();
    await momento("largada do checkpoint");
    await clicar(p, "#teste-largar");
    await page.mouse.move(...longe);
    await ate(o.pista === "cima1" ? 60 : 180);
    await momento("corrida do checkpoint");
    await clicar(p, "#teste-voltar");
    await rodar(page, 2);
  }

  return { passo420, blocoDerrubado, bandeira, marcos };
}

if (o["so-420"]) {
  const srv = await servir({ V: lerLado(BASE), C: lerLado(CAND) });
  const { b, info } = await abrirNavegador(o.motor);
  try {
    const res = {};
    for (const lado of ["V", "C"]) {
      const p = await abrirPagina(b, srv, lado, { dpr });
      res[lado] = await medirPasso420(p);
      await p.ctx.close();
    }
    const obj = { prova: "passo-420", ...info, base: BASE, candidata: CAND, pista: o.pista, ...res, igual: res.V.assinatura === res.C.assinatura };
    writeFileSync(saida, JSON.stringify(obj, null, 2) + "\n");
    console.log("passo-420", o.motor, o.pista, "V:", res.V.assinatura, "C:", res.C.assinatura, "igual:", obj.igual);
    process.exitCode = obj.igual ? 0 : 1;
  } finally {
    await b.close();
    srv.fechar();
  }
  process.exit(process.exitCode);
}

const baseArv = lerLado(BASE);
const candArv = lerLado(CAND);
const specs = { V: baseArv, V2: baseArv, C: candArv, X: candArv };
if (o.mutante) specs.M = { ref: CAND, mutantes: ["T"] };
const lados = Object.keys(specs);

const srv = await servir(specs);
const { b, info } = await abrirNavegador(o.motor);
const r = {};

try {
  for (const lado of lados) {
    const t0 = Date.now();
    const p = await abrirPagina(b, srv, lado, { dpr });
    p.plantar = lado === "X";
    const l = [];
    let dados = null, parou = null;
    try {
      dados = await rodarTestar(p, l);
    } catch (e) {
      if (lado !== "M") throw new Error(`${lado}, depois de «${l.at(-1)?.nome}»: ${e.message}`);
      parou = e.message;
    }
    await new Promise((ok) => setTimeout(ok, 200));
    r[lado] = {
      l, dados, parou, segundos: Math.round((Date.now() - t0) / 1000),
      console: p.console, erros: p.erros,
      falhas: srv.pedidos.filter((q) => q.lado === lado && q.status !== 200).map((q) => q.nome),
    };
    await p.ctx.close();
  }
} finally {
  await b.close();
  srv.fechar();
}

const V = r.V, C = r.C;
exigir(["C", "V2", "X"].every((k) => r[k].l.length === V.l.length), "lados com números de cenas diferentes");

const c = {
  cenas: V.l.length,
  imagemIgual: 0,
  estadoIgual: 0,
  ruidoV2ImagemIgual: 0,
  ruidoV2EstadoIgual: 0,
  pixelControleAcusado: 0,
  imagensDistintas: new Set(V.l.map((x) => x.sha)).size,
  passo420Igual: V.dados.passo420.assinatura === C.dados.passo420.assinatura && V.dados.passo420.assinatura === r.V2.dados.passo420.assinatura,
  mutanteFisica: r.M ? {
    cenas: r.M.l.length, imagemDif: 0, estadoDif: 0,
    passo420Dif: r.M.dados?.passo420?.assinatura !== C.dados.passo420.assinatura,
    passo420M: r.M.dados?.passo420?.assinatura || null,
    parou: r.M.parou,
  } : undefined,
};
const ruins = [];
if (o.png) mkdirSync(o.png, { recursive: true });

V.l.forEach((v, i) => {
  const q = (k) => r[k].l[i];
  const im = q("C").sha === v.sha;
  const es = q("C").estado === v.estado;
  const ri = q("V2").sha === v.sha;
  const re = q("V2").estado === v.estado;
  const px = q("X").sha !== q("C").sha;
  const dp = px ? diferenca(q("C").png, q("X").png) : null;
  const dx = dp && dp.caixa && dp.caixa[0] <= 640 * dpr && dp.caixa[2] >= 640 * dpr && dp.caixa[1] <= 400 * dpr && dp.caixa[3] >= 400 * dpr ? dp.n : 0;

  c.imagemIgual += im ? 1 : 0;
  c.estadoIgual += es ? 1 : 0;
  c.ruidoV2ImagemIgual += ri ? 1 : 0;
  c.ruidoV2EstadoIgual += re ? 1 : 0;
  c.pixelControleAcusado += dx > 0 ? 1 : 0;

  if (r.M?.l[i]) {
    if (r.M.l[i].sha !== q("C").sha) c.mutanteFisica.imagemDif++;
    if (r.M.l[i].estado !== q("C").estado) c.mutanteFisica.estadoDif++;
  }

  const ruim = !(im && es && ri && re && dx > 0);
  if (ruim) {
    const dVC = im ? null : diferenca(v.png, q("C").png);
    const dVV2 = ri ? null : diferenca(v.png, q("V2").png);
    ruins.push({ idx: i, nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VC: dVC, VV2: dVV2 });
    if (o.png && !im) {
      writeFileSync(`${o.png}/p2-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-V.png`, v.png);
      writeFileSync(`${o.png}/p2-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-C.png`, q("C").png);
      const diff = gerarDiffPng(v.png, q("C").png);
      if (diff) writeFileSync(`${o.png}/p2-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-DIFF.png`, diff);
    }
  }
});

const limpo = {
  consoleIgual: JSON.stringify(V.console) === JSON.stringify(C.console),
  semErrosC: !C.erros.length && !C.falhas.length,
  V: { console: V.console, erros: V.erros, falhas: V.falhas },
  C: { console: C.console, erros: C.erros, falhas: C.falhas },
};

const mutanteOk = !r.M || (c.mutanteFisica.passo420Dif && c.mutanteFisica.imagemDif > 0 && c.mutanteFisica.estadoDif > 0);
const passou = !ruins.length && c.passo420Igual && limpo.consoleIgual && limpo.semErrosC && mutanteOk;

const saidaObj = {
  prova: "prova2-testar",
  ...info,
  base: BASE,
  candidata: CAND,
  pista: o.pista,
  dpr,
  passo420: { V: V.dados.passo420, V2: r.V2.dados.passo420, C: C.dados.passo420 },
  resumo: c,
  limpo,
  ruins,
  passou,
};

writeFileSync(saida, JSON.stringify(saidaObj, null, 2) + "\n");
console.log("prova2-testar", o.motor, o.pista, "p420:", V.dados.passo420.assinatura, JSON.stringify(c), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : "");
process.exitCode = passou ? 0 : 1;
