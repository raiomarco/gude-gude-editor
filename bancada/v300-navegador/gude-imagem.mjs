// Prova 1 (IMAGEM): comparação RGBA pixel-a-pixel (e estado + assinatura física) entre v3.0 pura
// e v300-integracao, em editor e Testar 2D/3D (sem Worker e com ?worker=1), cobrindo:
// largada, checkpoint, recomeçar, queda de blocos, zoom entrando/saindo, troca de tema,
// freio (pegadas no piche) e barreira (batendo e caindo).
// Uso: node gude-imagem.mjs <editor|testar> <saida.jsonl> --pista <id> [--worker] [--queda] [--dpr 1] [--mutante] [--png pasta]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./gude-png.mjs";
import {
  BASE, CAND, abrirPagina, abrirPista, apertar, chrome, clicar, foto, load1,
  mouse, rodar, servir, soltarTecla, tecla,
} from "./gude-comum.mjs";

const { values: o, positionals: [modoProva, saida] } = parseArgs({
  allowPositionals: true,
  options: {
    pista: { type: "string", default: "freio-e-barreira" },
    dpr: { type: "string", default: "1" },
    worker: { type: "boolean", default: false },
    queda: { type: "boolean", default: false },
    mutante: { type: "boolean", default: false },
    png: { type: "string", default: "" },
  },
});

if (!modoProva || !saida) throw new Error("uso: node gude-imagem.mjs <editor|testar> <saida.jsonl> --pista <id>");
const dpr = +o.dpr;
const longe = [3, 400];
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };
const temFreioBarreira = o.pista === "freio-e-barreira" || o.pista === "freio-barreira-queda";

async function cenaEditor(p, l) {
  const { page, cdp } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);

  // Tela inicial (esconde/mostra para eliminar artefato determinístico de abertura)
  await ler(async () => {
    const e = document.getElementById("ed-lista");
    e.style.display = "none"; await F.pintar(); e.style.display = ""; await F.pintar();
  });
  await f("tela inicial");

  await abrirPista(page, o.pista);
  await mouse(cdp, "mouseMoved", longe);
  await f("pista aberta");

  // Zoom entrando e saindo no editor (testa turbos/freios/barreiras no zoom)
  const cam0 = await ler(() => v300.getCam());
  await ler(([x, y]) => v300.camera(x, y, 1.15), [cam0.x, cam0.y]);
  await f("editor zoom entrando");
  await ler(([x, y]) => v300.camera(x, y, 0.14), [cam0.x, cam0.y]);
  await f("editor zoom saindo");
  await ler(() => v300.verTudo());
  await f("editor ver tudo");

  // Lista de temas 2× (miniaturas) e troca de 2 temas
  await clicar(p, "#ed-tema");
  exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "lista de temas não abriu (1a)");
  await mouse(cdp, "mouseMoved", longe);
  await f("lista de temas (1a vez)");
  const temas = await ler(() => {
    const bs = [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled);
    const atual = bs.find((b) => b.classList.contains("escolhido"))?.dataset.tema;
    const outros = bs.filter((b) => b.dataset.tema !== atual).map((b) => b.dataset.tema);
    return [atual, outros[0], outros[1]];
  });
  await clicar(p, `#ed-temas button[data-tema="${temas[1]}"]`);
  await mouse(cdp, "mouseMoved", longe);
  await f("tema trocado, lista aberta");
  await clicar(p, "#ed-tema");
  await mouse(cdp, "mouseMoved", longe);
  await f("tema trocado, lista fechada");
  await clicar(p, "#ed-tema");
  await mouse(cdp, "mouseMoved", longe);
  await f("lista de temas (2a vez)");
  await clicar(p, `#ed-temas button[data-tema="${temas[2]}"]`);
  await clicar(p, "#ed-tema");
  await mouse(cdp, "mouseMoved", longe);
  await f("terceiro tema no editor");
  await tecla(p, "z"); await tecla(p, "z");
  await f("temas desfeitos");

  // Arrasto de peça (2 vezes seguidas se pista tem freio/barreira)
  async function arrastar(rotulo, id, alvos, minimo) {
    const p0 = await ler((id) => v300.pegavel(id), id);
    exigir(p0, `${rotulo}: sem ponto para pegar`);
    await mouse(cdp, "mouseMoved", p0); await rodar(page, 1);
    await mouse(cdp, "mousePressed", p0, 1);
    let ult = p0;
    for (const [i, [dx, dy]] of alvos.entries()) {
      const de = ult, para = [p0[0] + dx, p0[1] + dy];
      for (let k = 1; k <= 4; k++) {
        await mouse(cdp, "mouseMoved", [de[0] + ((para[0] - de[0]) * k) / 4, de[1] + ((para[1] - de[1]) * k) / 4], 1);
        await rodar(page, 1);
      }
      ult = para;
      const a = await ler(() => v300.arraste());
      exigir(a && a.tipo === "mover" && a.moveu && a.ids >= minimo, `${rotulo}: arraste inválido: ${JSON.stringify(a)}`);
      await f(`${rotulo}, momento ${i + 1}`);
    }
    await mouse(cdp, "mouseReleased", ult);
    await mouse(cdp, "mouseMoved", longe);
    await rodar(page, 2);
    await f(`${rotulo}, solta`);
  }

  let id = await ler(() => v300.escolher(0, 1, 0.35));
  await f("peça escolhida");
  await ler(() => v300.soltarEscolha());
  await rodar(page, 2);
  await arrastar("peça 1o arrasto", id, [[37, 21], [-90, -45]], 1);
  await arrastar("peça 2o arrasto", id, [[53, 24]], 1);
  if (temFreioBarreira) {
    const cnt = await ler(() => v300.contagemPista());
    exigir(cnt.freios > 0 && cnt.barreiras > 0, `freio/barreira sumiram após 2o arrasto: ${JSON.stringify(cnt)}`);
  }
  await tecla(p, "z"); await tecla(p, "z");
  await f("arrastos desfeitos");

  // Seta segurada + Ctrl+Z / Ctrl+Y
  id = await ler(() => v300.escolher(1, 2, 0.35));
  const x0 = await ler((id) => v300.lugar(id), id);
  await apertar(p, "ArrowRight", 11);
  await f("seta segurada");
  await soltarTecla(p, "ArrowRight");
  await f("seta solta");
  const x1 = await ler((id) => v300.lugar(id), id);
  exigir(Math.abs(x1[0] - x0[0] - 120) < 1e-6, `seta segurada não andou 120: ${x0} -> ${x1}`);
  await apertar(p, "z", 11); await soltarTecla(p, "z");
  await f("seta desfeita");

  // Sentido da Pista
  await clicar(p, "#ed-setas");
  await mouse(cdp, "mouseMoved", longe);
  await f("Sentido da Pista, perto");
  await ler(() => v300.verTudo());
  await f("Sentido da Pista, pista toda");

  // Na Maratona (cima4), Testar recusa porque passa do campo
  let recusa = null;
  if (o.pista === "cima4") {
    await clicar(p, "#ed-testar");
    recusa = await ler(() => [document.getElementById("ed-recados").textContent, document.getElementById("teste-externo").hidden]);
    exigir(recusa[1], "cima4 inteira abriu no Testar");
    await f("Testar recusado (cima4)");
  }

  await clicar(p, "#ed-sair"); await rodar(page, 2);
  if (await ler(() => document.getElementById("ed-lista").hidden)) { await clicar(p, "#ed-sair"); await rodar(page, 2); }
  exigir(!(await ler(() => document.getElementById("ed-lista").hidden)), "não voltou à tela inicial");
  await f("de volta à tela inicial");
  return { recusa };
}

async function cenaTestar(p, l, usaWorker) {
  const { page, cdp } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);
  const marcos = {};

  const abrirTeste = async () => {
    await clicar(p, "#ed-testar");
    await page.waitForFunction(
      () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled,
      null,
      { polling: 50, timeout: 60000 }
    );
    await mouse(cdp, "mouseMoved", longe);
    await rodar(page, 2);
    const temMotor = await ler(() => !!window.testeDoEditor.motor);
    exigir(temMotor === usaWorker, `motor esperado=${usaWorker}, obtido=${temMotor}`);
  };
  const modo = async (m) => {
    await clicar(p, `[data-modo="${m}"]`);
    await mouse(cdp, "mouseMoved", longe);
    await rodar(page, 1);
  };
  const ate = async (passos, chegaram = 1e9) => {
    for (;;) {
      const r = await ler(([a, b]) => F.ate(a, b), [passos, chegaram]);
      if (r[0] >= passos || r[1] >= chegaram) return r;
    }
  };
  const momento = async (nome, foco = null) => {
    marcos[nome] = await ler(() => {
      const s = testeDoEditor.sim;
      return {
        passos: s.passos, chegaram: s.chegaram.length, sairam: s.sairam.length,
        noFreio: s.bolinhas.filter((b) => b.viva && b.noFreio).length,
        batidasBarreira: (s.barreiras || []).reduce((acc, q) => acc + (q.batidas?.length || 0), 0),
        barreirasCaidas: (s.barreiras || []).filter((q) => q.caiu).length,
      };
    });
    await f(`${nome}, 2D`);
    await modo("3d");
    await f(`${nome}, 3D`);
    await ler((alvo) => {
      const t = testeDoEditor;
      F.cam = { ...t.cam };
      if (alvo) { Object.assign(t.cam, alvo); return; }
      const v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1];
      if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.85 });
    }, foco);
    await f(`${nome}, 3D de perto`);
    await modo("simples");
    await f(`${nome}, 2D de perto`);
    await ler(() => { Object.assign(testeDoEditor.cam, F.cam); });
  };

  await abrirPista(page, o.pista);
  await abrirTeste();
  await momento("largada");

  // Largar
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);
  await rodar(page, 45);
  exigir(await ler(() => testeDoEditor.sim.largou), "não largou");
  await momento("logo depois de largar");

  if (o.pista === "freio-e-barreira") {
    // Passo 220: bolinhas atravessando as poças de freio (pegadas no piche)
    await ate(220);
    await momento("freio pegadas no piche", { x: 640, y: 0, zoom: 1.0 });
    // Passo 420: bolinhas passando pela barreira e rebatendo no bumper -> clarão da barreira batendo
    await ate(420);
    await momento("barreira batendo", { x: 1120, y: 0, zoom: 1.0 });
    await ate(900);
    await momento("meio-fim");
  } else if (o.pista === "freio-barreira-queda") {
    // Passo 220: freio (pegadas no piche)
    await ate(220);
    await momento("freio pegadas no piche", { x: 620, y: 0, zoom: 1.0 });
    // Passo 340: caixa quebrando + barreira
    await ate(340);
    await momento("antes da queda", { x: 1050, y: 0, zoom: 0.9 });
    if (o.queda && !usaWorker) {
      await ler(() => F.ateExato(360));
      await ler(async () => {
        const { derrubarBlocos } = await import("./fisica.js");
        derrubarBlocos(testeDoEditor.sim, new Set([2, 3, 4]));
      });
      await rodar(page, 12);
      await momento("queda 1 (freio+caixa)", { x: 750, y: 0, zoom: 0.85 });
      await ler(() => F.ateExato(500));
      await ler(async () => {
        const { derrubarBlocos } = await import("./fisica.js");
        derrubarBlocos(testeDoEditor.sim, new Set([5, 6]));
      });
      await rodar(page, 12);
      await momento("queda 2 (barreira caindo)", { x: 1120, y: 0, zoom: 0.95 });
      await ler(() => F.ateExato(580));
      await momento("apos barreira cair", { x: 1120, y: 0, zoom: 0.95 });
    } else {
      await ate(480);
      await momento("barreira batendo", { x: 1120, y: 0, zoom: 1.0 });
    }
  } else {
    // cima4-corte e tudo-caro
    await ate(o.pista === "tudo-caro" ? 900 : 1800);
    await momento("meio");
    if (o.queda && !usaWorker) {
      const idsQueda = await ler(() => {
        const bs = testeDoEditor.pista.blocos || [];
        return bs.filter((b) => !/^(comeco|final)/.test(b.tipo)).slice(0, 3).map((b) => b.id);
      });
      if (idsQueda.length) {
        await ler(async (ids) => {
          const { derrubarBlocos } = await import("./fisica.js");
          derrubarBlocos(testeDoEditor.sim, new Set(ids));
        }, idsQueda);
        await rodar(page, 20);
        await momento("apos queda de blocos");
      }
    }
  }

  // Zoom entrando e saindo no Testar (2D e 3D: turbos no zoom e atlas das bolinhas)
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

  // Recomeçar
  await clicar(p, "#teste-recomecar");
  await page.waitForFunction(
    () => window.testeDoEditor?.sim && !document.getElementById("teste-largar").disabled && window.testeDoEditor.sim.passos === 0,
    null,
    { polling: 50, timeout: 60000 }
  );
  await rodar(page, 3);
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);
  await ate(180);
  await momento("recomecado");

  // Voltar ao editor, trocar de tema e testar 3D + 2D no novo tema
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);
  await clicar(p, "#ed-tema");
  const outroTema = await ler(() =>
    [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).dataset.tema
  );
  await clicar(p, `#ed-temas button[data-tema="${outroTema}"]`);
  await clicar(p, "#ed-tema");
  await mouse(cdp, "mouseMoved", longe);
  await abrirTeste();
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);
  await ate(120);
  await momento("outro tema");
  await clicar(p, "#teste-voltar");
  await rodar(page, 2);

  // Checkpoint (500 bolinhas na v3.0)
  const bandeira = await ler(() => v300.bandeira());
  if (bandeira) {
    await abrirTeste();
    await momento("checkpoint largada");
    await clicar(p, "#teste-largar");
    await mouse(cdp, "mouseMoved", longe);
    await ate(120);
    await momento("checkpoint andando");
    await clicar(p, "#teste-voltar");
    await rodar(page, 2);
  }

  return { marcos, bandeira };
}

const mutEspecificos =
  modoProva === "editor"
    ? (temFreioBarreira ? [["ME", ["E"]], ["MB", ["B"]]] : [["ME", ["E"]]])
    : (temFreioBarreira ? [["MF", ["F"]], ["MB", ["B"]]] : [["MT", ["T"]]]);

const specs = {
  V: { ref: BASE },
  C: { ref: CAND, sondaWorker: o.worker },
  V2: { ref: BASE },
  X: { ref: CAND, sondaWorker: o.worker },
};
if (o.mutante) {
  for (const [k, muts] of mutEspecificos) specs[k] = { ref: CAND, sondaWorker: o.worker, mutantes: muts };
}

const lados = Object.keys(specs);
const srv = await servir(specs);
const { b, info } = await chrome();
const r = {};
const anotar = (x) =>
  appendFileSync(saida, JSON.stringify({ prova: `imagem-${modoProva}`, pista: o.pista, worker: o.worker, queda: o.queda, dpr, candidata: CAND.slice(0, 8), ...x }) + "\n");

try {
  const fim = await Promise.allSettled(
    lados.map(async (lado) => {
      const t0 = Date.now();
      const usaWorker = o.worker && lado !== "V" && lado !== "V2";
      const p = await abrirPagina(b, srv, lado, { dpr, query: usaWorker ? "?worker=1" : "" });
      p.plantar = lado === "X";
      const l = [];
      let dados, parou = null;
      try {
        dados = modoProva === "editor" ? await cenaEditor(p, l) : await cenaTestar(p, l, usaWorker);
      } catch (e) {
        if (!lado.startsWith("M")) throw new Error(`${lado}, depois de «${l.at(-1)?.nome}»: ${e.message}`);
        parou = e.message;
      }
      await new Promise((ok) => setTimeout(ok, 200));
      const falhas = srv.pedidos.filter(([c, s]) => s !== 200 && c.startsWith(`/${lado}/`)).map(([c]) => c.replace(`/${lado}/`, ""));
      r[lado] = { l, dados, parou, console: p.console, erros: p.erros, falhas };
      anotar({
        lado, usaWorker, ...info, load1: load1(), segundos: Math.round((Date.now() - t0) / 1000),
        dados, parou, falhas, console: p.console, erros: p.erros,
        fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })),
      });
      await p.ctx.close();
    })
  );
  const errosRun = fim.filter((x) => x.status === "rejected").map((x) => x.reason.message);
  if (errosRun.length) throw new Error(errosRun.join("\n"));
} finally {
  await b.close();
  srv.fechar();
}

const V = r.V, C = r.C;
const limpo = {
  console: JSON.stringify(V.console) === JSON.stringify(C.console),
  semErros: !C.erros.length && !C.falhas.length,
  V: [V.console.length, V.erros.length, V.falhas.length],
  C: [C.console.length, C.erros.length, C.falhas.length],
};
const mutResumo = {};
for (const [k] of mutEspecificos) {
  if (r[k]) mutResumo[k] = { cenas: r[k].l.length, imagem: 0, estado: 0, parou: r[k].parou, primeiras: [] };
}
const c = {
  cenas: V.l.length, imagem: 0, estado: 0, ruidoImagem: 0, ruidoEstado: 0, pixel: 0,
  imagensDistintas: new Set(V.l.map((x) => x.sha)).size,
  mutantes: o.mutante ? mutResumo : undefined,
};
const ruins = [];
exigir(["C", "V2", "X"].every((k) => r[k].l.length === V.l.length), "lados com números de cenas diferentes");
if (o.png) mkdirSync(o.png, { recursive: true });

V.l.forEach((v, i) => {
  const q = (k) => r[k].l[i];
  const im = q("C").sha === v.sha || diferenca(v.png, q("C").png).n === 0;
  const es = q("C").estado === v.estado;
  const ri = q("V2").sha === v.sha || diferenca(v.png, q("V2").png).n === 0;
  const re = q("V2").estado === v.estado;
  const dp = diferenca(q("C").png, q("X").png);
  const dx = dp && dp.caixa && dp.caixa[0] <= 640 * dpr && dp.caixa[2] >= 640 * dpr && dp.caixa[1] <= 400 * dpr && dp.caixa[3] >= 400 * dpr ? dp.n : 0;
  c.imagem += im; c.estado += es; c.ruidoImagem += ri; c.ruidoEstado += re; c.pixel += dx > 0;
  for (const [k] of mutEspecificos) {
    const m = r[k]?.l[i];
    if (!m) continue;
    const mi = m.sha !== q("C").sha && diferenca(m.png, q("C").png).n > 0;
    const me = m.estado !== q("C").estado;
    mutResumo[k].imagem += mi;
    mutResumo[k].estado += me;
    if ((mi || me) && mutResumo[k].primeiras.length < 3) {
      mutResumo[k].primeiras.push(v.nome + (mi ? " (imagem)" : " (só estado)"));
    }
  }
  const ruim = !(im && es && ri && re && dx > 0);
  if (ruim) {
    ruins.push({
      nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx,
      VC: im ? null : diferenca(v.png, q("C").png),
      VV2: ri ? null : diferenca(v.png, q("V2").png),
    });
    if (o.png) {
      for (const k of ["V", "C", "V2", "X"]) writeFileSync(`${o.png}/${modoProva}-${o.pista}-w${+o.worker}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
      if (!es && v.bruto) for (const k of ["V", "C"]) writeFileSync(`${o.png}/${modoProva}-${o.pista}-w${+o.worker}-${String(i).padStart(2, "0")}-${k}.estado.txt`, q(k).bruto);
    }
  }
});

c.dadosIguais = JSON.stringify(V.dados) === JSON.stringify(C.dados);
const mutantesOk = !o.mutante || Object.values(mutResumo).every((m) => m.imagem > 0 || m.estado > 0 || !!m.parou);
const passou = !ruins.length && c.dadosIguais && limpo.console && limpo.semErros && mutantesOk;
anotar({ resumo: c, ruins, limpo, passou });
console.log(
  `imagem-${modoProva}`, o.pista, o.worker ? "worker=1" : "pagina", o.queda ? "queda" : "",
  JSON.stringify(c), JSON.stringify(limpo), passou ? "PASSOU" : "REPROVOU",
  ruins.length ? JSON.stringify(ruins.slice(0, 4)) : ""
);
process.exitCode = passou ? 0 : 1;
