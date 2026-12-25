// W186 Prova 1: Abertura, lista, temas, abrir pista; editor (arrastar peça e grupo,
// biblioteca, girar, tecla segurada seta/Ctrl+Z/Ctrl+Y, Sentido da Pista), salvar e reabrir.
// Uso: node bancada/w186/prova1-editor.mjs <saida.json> [--motor firefox] [--pista cima1] [--mutante] [--png <pasta>]
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca, gerarDiffPng } from "./png.mjs";
import {
  BASE, CAND, abrirNavegador, abrirPagina, abrirPista, apertar, clicar,
  foto, lerLado, longe, rodar, servir, soltarTecla, tecla,
} from "./comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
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

async function rodarEditor(p, l) {
  const { page } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);

  // 1. Abertura e lista
  await ler(async () => {
    const e = document.getElementById("ed-lista");
    e.style.display = "none"; await F.pintar();
    e.style.display = ""; await F.pintar();
  });
  await f("tela inicial");

  await abrirPista(page, o.pista);
  await page.mouse.move(...longe);
  await f("pista aberta");

  // 2. Temas
  await clicar(p, "#ed-tema");
  exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "a lista de temas não abriu");
  await page.mouse.move(...longe);
  await f("lista de temas aberta");

  const outro = await ler(() => [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).dataset.tema);
  await clicar(p, `#ed-temas button[data-tema="${outro}"]`);
  await page.mouse.move(...longe);
  await f("tema trocado, lista aberta");

  await clicar(p, "#ed-tema");
  await page.mouse.move(...longe);
  await f("tema trocado, lista fechada");

  // Renomear (pelo fluxo de Gerar código)
  await clicar(p, "#ed-salvar");
  if (await ler(() => !document.getElementById("nomes-externo").hidden)) {
    for (const [c, t] of [["nomes-pista", "Outro nome"], ["nomes-autor", "Bancada"]]) {
      await clicar(p, "#" + c);
      await ler(([c, t]) => {
        const el = document.getElementById(c);
        el.value = t;
        el.dispatchEvent(new Event("input", { bubbles: true }));
      }, [c, t]);
    }
    await f("janela do nome");
    await clicar(p, "#nomes-ok");
    exigir(!(await ler(() => document.getElementById("codigo-externo").hidden)), "não gerou o código");
    await page.mouse.move(...longe);
    await f("código gerado");
    await clicar(p, "#codigo-fechar");
  } else {
    await f("Gerar código recusado");
    await ler(() => {
      const c = document.getElementById("ed-nome");
      c.value = "Outro nome";
      c.dispatchEvent(new Event("input", { bubbles: true }));
    });
  }
  await page.mouse.move(...longe);
  await f("renomeada");

  await tecla(p, "z"); await f("tema desfeito");
  await tecla(p, "y"); await f("tema refeito");

  // 3. Arrastar peça e grupo
  async function arrastar(rotulo, id, alvos, minimo) {
    const p0 = await ler((id) => w186.pegavel(id), id);
    exigir(p0, `${rotulo}: sem ponto para pegar`);
    await page.mouse.move(p0[0], p0[1]);
    await rodar(page, 1);
    await page.mouse.down();
    const antes = l.length;
    let ult = p0;
    for (const [i, [dx, dy]] of alvos.entries()) {
      const de = ult, para = [p0[0] + dx, p0[1] + dy];
      for (let k = 1; k <= 4; k++) {
        await page.mouse.move(de[0] + ((para[0] - de[0]) * k) / 4, de[1] + ((para[1] - de[1]) * k) / 4);
        await rodar(page, 1);
      }
      ult = para;
      const a = await ler(() => w186.arraste());
      exigir(a && a.tipo === "mover" && a.moveu && a.ids >= minimo, `${rotulo}: o arrasto não vale: ${JSON.stringify(a)}`);
      await f(`${rotulo}, momento ${i + 1}`);
    }
    exigir(new Set(l.slice(antes).map((x) => x.sha)).size === alvos.length, `${rotulo}: momentos com a mesma imagem`);
    await page.mouse.up();
    await page.mouse.move(...longe);
    await rodar(page, 2);
    await f(`${rotulo}, solta`);
  }

  let id = await ler(() => w186.escolher(0, 1, 0.35));
  await f("peça escolhida");
  await ler(() => w186.soltarEscolha());
  await rodar(page, 2);
  await arrastar("peça", id, [[37, 21], [-120, -47], [83, -90]], 1);
  await tecla(p, "z"); await f("peça, desfeito");
  await tecla(p, "y"); await f("peça, refeito");
  await tecla(p, "z");

  // Girar
  await ler(() => w186.escolher(1, 3, 0.35));
  await tecla(p, "e"); await f("girada");
  await tecla(p, "z"); await f("giro desfeito");

  // Arrastar grupo
  id = await ler(() => w186.grupo(0, 2, 4, 0.35));
  await rodar(page, 2);
  await arrastar("grupo", id, [[45, -30], [-90, 66], [128, 71]], 2);
  await tecla(p, "z"); await f("grupo, desfeito");

  // Tecla segurada: seta, Ctrl+Z, Ctrl+Y
  id = await ler(() => w186.escolher(1, 2, 0.35));
  const x0 = await ler((id) => w186.lugar(id), id);
  await apertar(p, "ArrowRight", 11);
  await f("seta segurada");
  const x1 = await ler((id) => w186.lugar(id), id);
  exigir(Math.abs(x1[0] - x0[0] - 120) < 1e-6, `a seta segurada não andou 12 passos: ${x0} -> ${x1}`);
  await soltarTecla(p, "ArrowRight");
  await f("seta solta");

  await apertar(p, "z", 11);
  await f("desfazer segurado");
  await soltarTecla(p, "z");
  const xVolta = await ler((id) => w186.lugar(id), id);
  exigir(Math.abs(xVolta[0] - x0[0]) < 1e-6, `desfazer segurado não voltou ao lugar: ${xVolta} vs ${x0}`);

  await apertar(p, "y", 4);
  await soltarTecla(p, "y");
  await f("refazer segurado");

  // Biblioteca: apagar peça e puxar uma reta da biblioteca
  await tecla(p, "Delete");
  await f("peça apagada");
  if ((await ler(() => w186.quantas())) < 200) {
    await clicar(p, '.ed-aba[data-grupo="Pista"]');
    await rodar(page, 1);
    const q = await ler(() => {
      const r = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === "reta").getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    });
    const n0 = await ler(() => w186.quantas());
    await page.mouse.move(q[0], q[1]);
    await page.mouse.down();
    for (let k = 1; k <= 8; k++) {
      await page.mouse.move(q[0] + ((700 - q[0]) * k) / 8, q[1] + ((330 - q[1]) * k) / 8);
      await rodar(page, 1);
    }
    exigir((await ler(() => w186.quantas())) === n0 + 1, "a peça da biblioteca não veio");
    await f("peça da biblioteca na mão");
    await page.mouse.up();
    await page.mouse.move(...longe);
    await f("peça da biblioteca solta");
    await tecla(p, "z"); await f("biblioteca desfeita");
  }
  await tecla(p, "z"); await f("apagar desfeito");

  // Sentido da Pista
  exigir(!(await ler(() => document.getElementById("ed-setas").checked)), "Sentido da Pista já veio marcado");
  await clicar(p, "#ed-setas");
  await page.mouse.move(...longe);
  exigir((await ler(() => w186.setas())) > 0, "sem setas");
  await f("Sentido da Pista, perto");
  await ler(() => w186.verTudo());
  await f("Sentido da Pista, pista toda");

  // Voltar à lista
  await clicar(p, "#ed-sair");
  await rodar(page, 2);
  if (await ler(() => document.getElementById("ed-lista").hidden)) {
    await clicar(p, "#ed-sair");
    await rodar(page, 2);
  }
  exigir(!(await ler(() => document.getElementById("ed-lista").hidden)), "não voltou à tela inicial");
  await f("de volta à tela inicial");
}

const semOrdem = (c) => {
  const [nome, autor, tema, blocos] = JSON.parse(c);
  return JSON.stringify([
    nome, autor, tema,
    blocos.map(({ entradaNaSequencia, ...b }) =>
      JSON.stringify(b, (k, v) => (typeof v === "number" ? Math.round(v * 1e3) / 1e3 + 0 : v))
    ).sort(),
  ]);
};

async function rodarSalvarReabrir(p) {
  const { page } = p;
  const ler = (e, a) => page.evaluate(e, a);
  const gerar = async (autor) => {
    await clicar(p, "#ed-salvar");
    if (await ler(() => document.getElementById("nomes-externo").hidden)) {
      return { recusou: await ler(() => document.getElementById("ed-recados").textContent) };
    }
    await ler((a) => {
      const c = document.getElementById("nomes-autor");
      c.value = a;
      c.dispatchEvent(new Event("input", { bubbles: true }));
    }, autor);
    await clicar(p, "#nomes-ok");
    exigir(!(await ler(() => document.getElementById("codigo-externo").hidden)), "não gerou: " + (await ler(() => document.getElementById("nomes-erro").textContent)));
    const r = await ler(() => ({
      codigo: document.getElementById("codigo-texto").value,
      info: document.getElementById("codigo-info").textContent,
      conteudo: w186.conteudo(),
      pista: w186.pista(true),
    }));
    await clicar(p, "#codigo-fechar");
    return r;
  };
  const reabrir = async (codigo) => {
    await clicar(p, "#ed-sair");
    await rodar(page, 2);
    exigir(!(await ler(() => document.getElementById("ed-lista").hidden)), "não saiu para a lista");
    await ler((c) => { document.querySelector(".ext-campo").value = c; }, codigo);
    await clicar(p, ".ext-abrir button");
    await rodar(page, 2);
    const e = await ler(() => document.querySelector(".ext-erro")?.textContent);
    exigir(!(await ler(() => document.getElementById("ed-construcao").hidden)), "o código não abriu: " + e);
  };

  await abrirPista(page, o.pista);
  await clicar(p, "#ed-tema");
  await ler(() => [...document.querySelectorAll("#ed-temas button")].find((b) => !b.classList.contains("escolhido") && !b.disabled).click());
  await clicar(p, "#ed-tema");
  await ler(() => {
    const c = document.getElementById("ed-nome");
    c.value = "Salva e reaberta";
    c.dispatchEvent(new Event("input", { bubbles: true }));
    w186.escolher(1, 2);
  });
  await tecla(p, "e");
  await tecla(p, "z");
  await tecla(p, "a");
  await apertar(p, "ArrowRight", 2);
  await soltarTecla(p, "ArrowRight");

  const um = await gerar("Bancada");
  if (um.recusou) return { recusou: um.recusou };
  await reabrir(um.codigo);
  const aberta = await ler(() => ({ conteudo: w186.conteudo(), pista: w186.pista(true) }));
  const dois = await gerar("Bancada");
  await reabrir(dois.codigo);
  const outra = await ler(() => ({ conteudo: w186.conteudo(), pista: w186.pista(true) }));
  return {
    letras: um.codigo.length,
    codigoSha: um.codigo.slice(0, 24) + "..." + um.codigo.length,
    codigoIgual: um.codigo === dois.codigo,
    conteudoIgual: semOrdem(um.conteudo) === semOrdem(aberta.conteudo),
    mesmaOrdem: um.conteudo === aberta.conteudo,
    pistaIgual: um.pista === aberta.pista,
    segundaVoltaIgual: aberta.conteudo === outra.conteudo && aberta.pista === outra.pista,
    pista: aberta.pista,
    codigoExato: um.codigo,
  };
}

const baseArv = lerLado(BASE);
const candArv = lerLado(CAND);
const specs = { V: baseArv, V2: baseArv, C: candArv, X: candArv };
if (o.mutante) specs.M = { ref: CAND, mutantes: ["E"] };
const lados = Object.keys(specs);

const srv = await servir(specs);
const { b, info } = await abrirNavegador(o.motor);
const r = {};
const salvarRes = {};

try {
  // Editor: roda os lados sequencialmente ou em pares para evitar disputa de foco de teclado entre abas no Firefox!
  for (const lado of lados) {
    const t0 = Date.now();
    const p = await abrirPagina(b, srv, lado, { dpr });
    p.plantar = lado === "X";
    const l = [];
    let parou = null;
    try {
      await rodarEditor(p, l);
    } catch (e) {
      if (lado !== "M") throw new Error(`${lado}, depois de «${l.at(-1)?.nome}»: ${e.message}`);
      parou = e.message;
    }
    await new Promise((ok) => setTimeout(ok, 200));
    r[lado] = {
      l, parou, segundos: Math.round((Date.now() - t0) / 1000),
      console: p.console, erros: p.erros,
      falhas: srv.pedidos.filter((q) => q.lado === lado && q.status !== 200).map((q) => q.nome),
    };
    await p.ctx.close();
  }

  // Salvar e reabrir: V e C
  for (const lado of ["V", "C"]) {
    const p = await abrirPagina(b, srv, lado, { dpr });
    const dados = await rodarSalvarReabrir(p);
    salvarRes[lado] = { dados, console: p.console, erros: p.erros };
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
  mutanteEditor: r.M ? { cenas: r.M.l.length, imagemDif: 0, estadoDif: 0, parou: r.M.parou } : undefined,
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
    if (r.M.l[i].sha !== q("C").sha) c.mutanteEditor.imagemDif++;
    if (r.M.l[i].estado !== q("C").estado) c.mutanteEditor.estadoDif++;
  }

  const ruim = !(im && es && ri && re && dx > 0);
  if (ruim) {
    const dVC = im ? null : diferenca(v.png, q("C").png);
    const dVV2 = ri ? null : diferenca(v.png, q("V2").png);
    ruins.push({ idx: i, nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VC: dVC, VV2: dVV2 });
    if (o.png && !im) {
      writeFileSync(`${o.png}/p1-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-V.png`, v.png);
      writeFileSync(`${o.png}/p1-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-C.png`, q("C").png);
      const diff = gerarDiffPng(v.png, q("C").png);
      if (diff) writeFileSync(`${o.png}/p1-${o.motor}-${o.pista}-${String(i).padStart(2, "0")}-DIFF.png`, diff);
    }
  }
});

const salvarIgual = JSON.stringify(salvarRes.V.dados) === JSON.stringify(salvarRes.C.dados);
const salvarOk = salvarIgual && salvarRes.C.dados.conteudoIgual && salvarRes.C.dados.segundaVoltaIgual &&
  !salvarRes.C.erros.length && !salvarRes.V.erros.length;

const limpo = {
  consoleIgual: JSON.stringify(V.console) === JSON.stringify(C.console),
  semErrosC: !C.erros.length && !C.falhas.length,
  V: { console: V.console, erros: V.erros, falhas: V.falhas },
  C: { console: C.console, erros: C.erros, falhas: C.falhas },
};

const passou =
  !ruins.length &&
  salvarOk &&
  limpo.consoleIgual &&
  limpo.semErrosC &&
  (!r.M || c.mutanteEditor.imagemDif > 0 || c.mutanteEditor.estadoDif > 0 || !!r.M.parou);

const saidaObj = {
  prova: "prova1-editor",
  ...info,
  base: BASE,
  candidata: CAND,
  pista: o.pista,
  dpr,
  resumo: c,
  salvar: {
    igualABase: salvarIgual,
    ok: salvarOk,
    V: { ...salvarRes.V.dados, codigoExato: undefined },
    C: { ...salvarRes.C.dados, codigoExato: undefined },
  },
  limpo,
  ruins,
  passou,
};

writeFileSync(saida, JSON.stringify(saidaObj, null, 2) + "\n");
console.log("prova1-editor", o.motor, o.pista, JSON.stringify(c), "salvarOk:", salvarOk, passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : "");
process.exitCode = passou ? 0 : 1;
