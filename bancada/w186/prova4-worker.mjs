// W186 Prova 4: Worker (?worker=1) — corrida igual (imagem, estado e assinatura da física,
// inclusive passo 420) e falhas (na abertura e no meio no passo 60 voltam para a página).
// Uso:
//   node bancada/w186/prova4-worker.mjs corrida <saida.json> [--motor firefox] [--pista cima1] [--mutante] [--png <pasta>]
//   node bancada/w186/prova4-worker.mjs falhas <saida.json> [--motor firefox]
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca, gerarDiffPng } from "./png.mjs";
import {
  BASE, CAND, SO_SEMENTE, abrirNavegador, abrirPagina, abrirPista, clicar,
  definicao, foto, lerLado, longe, rodar, servir,
} from "./comum.mjs";

const { values: o, positionals: [modoProva, saida] } = parseArgs({
  allowPositionals: true,
  options: {
    motor: { type: "string", default: "firefox" },
    pista: { type: "string", default: "cima1" },
    dpr: { type: "string", default: "1" },
    png: { type: "string", default: "" },
    mutante: { type: "boolean", default: false },
  },
});

const dpr = +o.dpr;
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

async function cenaCorrida(p, l, esperaWorker) {
  const { page } = p;
  const f = (nome) => foto(p, nome, l, { usarSondaWorker: esperaWorker });
  const ler = (e, a) => page.evaluate(e, a);

  const abrir = async () => {
    await clicar(p, "#ed-testar");
    await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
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

  const temWorker = await ler(() => !!testeDoEditor.motor);
  if (esperaWorker) exigir(temWorker, "esperava Worker ativo (testeDoEditor.motor), mas veio nulo");
  else exigir(!temWorker, "base não deveria usar Worker");

  await momento("largada");
  await clicar(p, "#teste-largar");
  await page.mouse.move(...longe);
  await ler(() => F.ateExato(420));
  exigir(await ler(() => testeDoEditor.sim.largou), "não largou");

  const passo420 = await ler(async (usaW) => {
    const s = testeDoEditor.sim;
    const ass = usaW ? s._assinaturaSonda : (await import("./fisica.js")).assinatura(s);
    return { passos: s.passos, semente: s.semente, chegaram: s.chegaram.length, sairam: s.sairam.length, assinatura: ass };
  }, esperaWorker);
  exigir(passo420.passos === 420, `esperava passo 420, veio ${passo420.passos}`);
  await momento("passo 420");

  // Pausa
  const pausar = () => ler(() => document.querySelector('[data-teste="pausar"]').click());
  await pausar();
  const a = await ler(() => testeDoEditor.sim.passos);
  await f("pausado");
  await rodar(page, 20);
  exigir((await ler(() => testeDoEditor.sim.passos)) === a && (await ler(() => testeDoEditor.pausado)), "andou pausado");
  await pausar();
  await rodar(page, 10);
  exigir((await ler(() => testeDoEditor.sim.passos)) > a, "não voltou da pausa");
  await f("de volta da pausa");

  // Recomeçar
  await clicar(p, "#teste-recomecar");
  await page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { polling: 50, timeout: 60000 });
  await rodar(page, 3);
  await clicar(p, "#teste-largar");
  await page.mouse.move(...longe);
  await ate(240);
  await f("recomecado");

  // Voltar
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);
  await f("de volta ao editor");

  // Checkpoint
  const bandeira = await ler(() => w186.bandeira());
  if (bandeira) {
    await abrir();
    await momento("largada do checkpoint");
    await clicar(p, "#teste-largar");
    await page.mouse.move(...longe);
    await ate(o.pista === "cima1" ? 60 : 180);
    await momento("corrida do checkpoint");
    await clicar(p, "#teste-voltar");
    await rodar(page, 2);
  }
  return { temWorker, passo420, bandeira };
}

async function rodarCorrida() {
  const baseArv = lerLado(BASE);
  const workerArv = lerLado(CAND, { sondaAssinaturaWorker: true });
  const specs = { V: baseArv, V2: baseArv, W: workerArv, X: workerArv };
  if (o.mutante) specs.M = { ref: CAND, mutantes: ["T"], sondaAssinaturaWorker: true };
  const lados = Object.keys(specs);

  const srv = await servir(specs);
  const { b, info } = await abrirNavegador(o.motor);
  const r = {};

  try {
    for (const lado of lados) {
      const esperaWorker = lado === "W" || lado === "X" || lado === "M";
      const t0 = Date.now();
      const p = await abrirPagina(b, srv, lado, { dpr, query: esperaWorker ? "?worker=1" : "" });
      p.plantar = lado === "X";
      const l = [];
      let dados = null, parou = null;
      try {
        dados = await cenaCorrida(p, l, esperaWorker);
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

  const V = r.V, W = r.W;
  exigir(["W", "V2", "X"].every((k) => r[k].l.length === V.l.length), "lados com números de cenas diferentes");

  const c = {
    cenas: V.l.length,
    imagemIgual: 0,
    estadoIgual: 0,
    ruidoV2ImagemIgual: 0,
    ruidoV2EstadoIgual: 0,
    pixelControleAcusado: 0,
    passo420Igual: V.dados.passo420.assinatura === W.dados.passo420.assinatura && V.dados.passo420.assinatura === r.V2.dados.passo420.assinatura,
    mutanteWorker: r.M ? {
      cenas: r.M.l.length, imagemDif: 0, estadoDif: 0,
      passo420Dif: r.M.dados?.passo420?.assinatura !== W.dados.passo420.assinatura,
      parou: r.M.parou,
    } : undefined,
  };
  const ruins = [];
  if (o.png) mkdirSync(o.png, { recursive: true });

  V.l.forEach((v, i) => {
    const q = (k) => r[k].l[i];
    const im = q("W").sha === v.sha;
    const es = q("W").estado === v.estado;
    const ri = q("V2").sha === v.sha;
    const re = q("V2").estado === v.estado;
    const px = q("X").sha !== q("W").sha;
    const dp = px ? diferenca(q("W").png, q("X").png) : null;
    const dx = dp && dp.caixa && dp.caixa[0] <= 640 * dpr && dp.caixa[2] >= 640 * dpr && dp.caixa[1] <= 400 * dpr && dp.caixa[3] >= 400 * dpr ? dp.n : 0;

    c.imagemIgual += im ? 1 : 0;
    c.estadoIgual += es ? 1 : 0;
    c.ruidoV2ImagemIgual += ri ? 1 : 0;
    c.ruidoV2EstadoIgual += re ? 1 : 0;
    c.pixelControleAcusado += dx > 0 ? 1 : 0;

    if (r.M?.l[i]) {
      if (r.M.l[i].sha !== q("W").sha) c.mutanteWorker.imagemDif++;
      if (r.M.l[i].estado !== q("W").estado) c.mutanteWorker.estadoDif++;
    }

    const ruim = !(im && es && ri && re && dx > 0);
    if (ruim) {
      const dVW = im ? null : diferenca(v.png, q("W").png);
      const dVV2 = ri ? null : diferenca(v.png, q("V2").png);
      ruins.push({ idx: i, nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VW: dVW, VV2: dVV2 });
      if (o.png && !im) {
        writeFileSync(`${o.png}/p4-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-V.png`, v.png);
        writeFileSync(`${o.png}/p4-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-W.png`, q("W").png);
        const diff = gerarDiffPng(v.png, q("W").png);
        if (diff) writeFileSync(`${o.png}/p4-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-DIFF.png`, diff);
      }
    }
  });

  const limpo = {
    consoleIgual: JSON.stringify(V.console) === JSON.stringify(W.console),
    semErrosW: !W.erros.length && !W.falhas.length,
    V: { console: V.console, erros: V.erros, falhas: V.falhas },
    W: { console: W.console, erros: W.erros, falhas: W.falhas },
  };

  const mutanteOk = !r.M || (c.mutanteWorker.passo420Dif && c.mutanteWorker.imagemDif > 0 && c.mutanteWorker.estadoDif > 0);
  const passou = !ruins.length && c.passo420Igual && limpo.consoleIgual && limpo.semErrosW && mutanteOk;

  const obj = {
    prova: "prova4-worker-corrida",
    ...info,
    base: BASE,
    candidata: CAND,
    pista: o.pista,
    dpr,
    passo420: { V: V.dados.passo420, V2: r.V2.dados.passo420, W: W.dados.passo420 },
    resumo: c,
    limpo,
    ruins,
    passou,
  };
  writeFileSync(saida, JSON.stringify(obj, null, 2) + "\n");
  console.log("prova4-worker-corrida", o.motor, o.pista, "p420:", W.dados.passo420.assinatura, JSON.stringify(c), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : "");
  process.exitCode = passou ? 0 : 1;
}

async function rodarFalhas() {
  const specs = {
    V: lerLado(BASE),
    FA: { ref: CAND, falhaWorker: "abertura" },
    FM: { ref: CAND, falhaWorker: "meio" },
  };
  const srv = await servir(specs);
  const { b, info } = await abrirNavegador(o.motor);

  async function assinaturaBase(pista, passosAlvo, sementeAlvo, tempoDaLargada) {
    const p = await abrirPagina(b, srv, "V", { initScript: null, esperarSonda: false });
    const hash = await p.page.evaluate(async ([def, id, passosAlvo, sementeAlvo, tempoDaLargada]) => {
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
    await p.ctx.close();
    return hash;
  }

  const casos = [];
  try {
    // 1) Falha na abertura do Worker
    for (const pista of ["cima1", "tudo-caro"]) {
      const p = await abrirPagina(b, srv, "FA", { query: "?worker=1", initScript: SO_SEMENTE });
      await p.page.evaluate(async ([def, id]) => { w186.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
      await p.page.click("#ed-testar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const antes = await p.page.evaluate(() => ({
        motor: !!testeDoEditor.motor,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        temCompletarCelulas: typeof testeDoEditor.sim.completarCelulas === "function",
        semente: testeDoEditor.sim.semente,
      }));
      await p.page.click("#teste-largar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && window.testeDoEditor.sim.passos >= 180, null, { timeout: 30000 });
      await p.page.evaluate(() => document.querySelector('[data-teste="pausar"]').click());
      await p.page.waitForTimeout(100);
      const apos = await p.page.evaluate(async () => {
        const s = testeDoEditor.sim;
        const { assinatura } = await import("./fisica.js");
        return { passos: s.passos, tempoDaLargada: s.tempoDaLargada, assinatura: assinatura(s), semente: s.semente, motor: !!testeDoEditor.motor };
      });
      await p.page.click("#teste-voltar");
      await p.page.waitForSelector("#ed-barra", { state: "visible", timeout: 10000 });
      await p.page.click("#ed-testar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const segundaVez = await p.page.evaluate(() => ({ motor: !!testeDoEditor.motor, workerIndisponivel: !!testeDoEditor.workerIndisponivel }));
      await p.page.click("#teste-voltar");
      const erros = [...p.erros];
      const consoleErr = p.console.filter((m) => m.startsWith("error:"));
      await p.ctx.close();

      const hashV = await assinaturaBase(pista, apos.passos, apos.semente, apos.tempoDaLargada);
      const passou = !antes.motor && antes.workerIndisponivel && !apos.motor &&
        apos.passos >= 180 && apos.assinatura === hashV && !segundaVez.motor && segundaVez.workerIndisponivel &&
        erros.length === 0;
      casos.push({ caso: "falha-abertura", pista, antes, apos, hashV, assinaturaIgual: apos.assinatura === hashV, segundaVez, erros, consoleErr, passou });
    }

    // 2) Falha no meio do Worker (passo 60)
    for (const pista of ["cima1", "tudo-caro"]) {
      const p = await abrirPagina(b, srv, "FM", { query: "?worker=1", initScript: SO_SEMENTE });
      await p.page.evaluate(async ([def, id]) => { w186.abrir(def || (await import("./blocos.js")).PISTAS_OFICIAIS[id]); }, [definicao(pista), pista]);
      await p.page.click("#ed-testar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const iniciouComWorker = await p.page.evaluate(() => !!testeDoEditor.motor);
      await p.page.click("#teste-largar");
      await p.page.waitForFunction(() => {
        const av = document.getElementById("teste-situacao");
        return av && !av.hidden && av.textContent.includes("segundo plano parou");
      }, null, { timeout: 30000 });
      const naFalha = await p.page.evaluate(() => ({
        aviso: document.getElementById("teste-situacao").textContent,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        erro: !!testeDoEditor.erro,
      }));
      await p.page.click("#teste-recomecar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && !testeDoEditor.motor && !document.getElementById("teste-largar").disabled, null, { timeout: 30000 });
      const aposRecomecar = await p.page.evaluate(() => ({
        motor: !!testeDoEditor.motor,
        workerIndisponivel: !!testeDoEditor.workerIndisponivel,
        temCompletarCelulas: typeof testeDoEditor.sim.completarCelulas === "function",
        avisoOculto: document.getElementById("teste-situacao").hidden,
      }));
      await p.page.click("#teste-largar");
      await p.page.waitForFunction(() => window.testeDoEditor?.sim && window.testeDoEditor.sim.passos >= 180, null, { timeout: 30000 });
      await p.page.evaluate(() => document.querySelector('[data-teste="pausar"]').click());
      await p.page.waitForTimeout(100);
      const apos = await p.page.evaluate(async () => {
        const s = testeDoEditor.sim;
        const { assinatura } = await import("./fisica.js");
        return { passos: s.passos, tempoDaLargada: s.tempoDaLargada, assinatura: assinatura(s), semente: s.semente, motor: !!testeDoEditor.motor };
      });
      await p.page.click("#teste-voltar");
      const erros = [...p.erros];
      const consoleErr = p.console.filter((m) => m.startsWith("error:"));
      await p.ctx.close();

      const hashV = await assinaturaBase(pista, apos.passos, apos.semente, apos.tempoDaLargada);
      const passou = iniciouComWorker && naFalha.workerIndisponivel && naFalha.erro &&
        !aposRecomecar.motor && aposRecomecar.workerIndisponivel && aposRecomecar.avisoOculto &&
        apos.passos >= 180 && apos.assinatura === hashV && erros.length === 0;
      casos.push({ caso: "falha-meio", pista, iniciouComWorker, naFalha, aposRecomecar, apos, hashV, assinaturaIgual: apos.assinatura === hashV, erros, consoleErr, passou });
    }
  } finally {
    await b.close();
    srv.fechar();
  }

  const passou = casos.every((c) => c.passou);
  const obj = { prova: "prova4-worker-falhas", ...info, base: BASE, candidata: CAND, casos, passou };
  writeFileSync(saida, JSON.stringify(obj, null, 2) + "\n");
  console.log("prova4-worker-falhas", o.motor, casos.map((c) => `${c.caso}/${c.pista}:${c.passou ? "OK" : "FAIL"}`).join(" "), passou ? "PASSOU" : "REPROVOU");
  process.exitCode = passou ? 0 : 1;
}

if (modoProva === "corrida") await rodarCorrida();
else if (modoProva === "falhas") await rodarFalhas();
else throw new Error("modo inválido: use corrida ou falhas");
