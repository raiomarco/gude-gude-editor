// I184: cenas extras no navegador para os PRs novos e suas combinações:
// 1) Lista de temas aberta duas vezes (miniatura-cache + desenho-cache)
// 2) Testar 3D pela segunda vez e alternando dois temas (+ 3o tema para despejo LRU)
// 3) Tecla segurada, biblioteca, desfazer, refazer e tema DEPOIS de Testar
// 4) Dois zooms alternados com 1.000 bolinhas em 3D (atlas das bolinhas)
// Lados: V (base d0b95eca), C (candidata d9377623), V2 (base de novo: ruído), X (1 pixel plantado) e opcional --mutante (M).
// uso: node bancada/i184/extras.mjs <saida.jsonl> [--pista cima1] [--dpr 1] [--mutante] [--png <pasta>]
import { appendFileSync, mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { diferenca } from "./png.mjs";
import { CAND, abrirPagina, abrirPista, apertar, chrome, clicar, foto, mouse, rodar, servir, soltarTecla, tecla } from "./comum.mjs";

const { values: o, positionals: [saida] } = parseArgs({
  allowPositionals: true,
  options: {
    pista: { type: "string", default: "cima1" },
    dpr: { type: "string", default: "1" },
    png: { type: "string", default: "" },
    mutante: { type: "boolean", default: false },
  },
});
const dpr = +o.dpr;
const anotar = (x) => appendFileSync(saida, JSON.stringify({ prova: "extras", pista: o.pista, dpr, candidata: CAND, ...x }) + "\n");
const longe = [3, 400];
const exigir = (ok, texto) => { if (!ok) throw new Error(texto); };

async function executar(p, l) {
  const { page, cdp } = p;
  const f = (nome) => foto(p, nome, l);
  const ler = (e, a) => page.evaluate(e, a);
  const abrirTeste = async () => {
    await clicar(p, "#ed-testar");
    await page.waitForFunction(() => window.testeDoEditor.sim, null, { polling: 50, timeout: 60000 });
    await mouse(cdp, "mouseMoved", longe);
    await rodar(page, 2);
  };
  const modo = async (m) => {
    await clicar(p, `[data-modo="${m}"]`);
    await mouse(cdp, "mouseMoved", longe);
    await rodar(page, 1);
  };
  const ate = async (passos) => {
    for (;;) {
      const r = await ler((a) => F.ate(a, 1e9), passos);
      if (r[0] >= passos) return r;
    }
  };
  const voltar = async () => {
    await clicar(p, "#teste-voltar");
    await rodar(page, 2);
  };
  const escolherTema = async (tema) => {
    if (await ler(() => document.getElementById("ed-temas").hidden)) {
      await clicar(p, "#ed-tema");
      exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "lista de temas não abriu");
    }
    await clicar(p, `#ed-temas button[data-tema="${tema}"]`);
    await clicar(p, "#ed-tema");
    await mouse(cdp, "mouseMoved", longe);
    await rodar(page, 1);
  };

  await abrirPista(page, o.pista);
  await mouse(cdp, "mouseMoved", longe);

  // 1) Lista de temas aberta duas vezes
  await clicar(p, "#ed-tema");
  exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "temas 1a vez não abriu");
  await mouse(cdp, "mouseMoved", longe);
  await f("lista de temas aberta (1a vez)");
  const temas = await ler(() => {
    const botoes = [...document.querySelectorAll("#ed-temas button")].filter((b) => !b.disabled);
    const atual = botoes.find((b) => b.classList.contains("escolhido"))?.dataset.tema;
    const outros = botoes.filter((b) => b.dataset.tema !== atual).map((b) => b.dataset.tema);
    return [atual, outros[0], outros[1]];
  });
  exigir(temas.every(Boolean), "menos de 3 temas disponíveis: " + JSON.stringify(temas));
  await clicar(p, "#ed-tema");
  await mouse(cdp, "mouseMoved", longe);
  await rodar(page, 1);
  await clicar(p, "#ed-tema");
  exigir(!(await ler(() => document.getElementById("ed-temas").hidden)), "temas 2a vez não abriu");
  await mouse(cdp, "mouseMoved", longe);
  await f("lista de temas aberta (2a vez)");
  await clicar(p, "#ed-tema");
  await mouse(cdp, "mouseMoved", longe);

  // 2) Testar 3D pela segunda vez e alternando dois temas (+ 3o tema e retorno ao 1o)
  const rodar3D = async (rotulo) => {
    await abrirTeste();
    await modo("3d");
    await clicar(p, "#teste-largar");
    await mouse(cdp, "mouseMoved", longe);
    await ate(60);
    await ler(() => {
      const t = testeDoEditor, v = t.sim.bolinhas.filter((b) => b.viva), b = v[v.length >> 1];
      if (b) Object.assign(t.cam, { x: b.x, y: b.y, zoom: 0.75 });
    });
    await f(rotulo);
    await modo("simples");
    await voltar();
  };
  await rodar3D("Testar 3D tema A (1a vez)");
  await rodar3D("Testar 3D tema A (2a vez)");
  await escolherTema(temas[1]);
  await rodar3D("Testar 3D tema B (1a vez)");
  await escolherTema(temas[0]);
  await rodar3D("Testar 3D tema A (alternado)");
  await escolherTema(temas[1]);
  await rodar3D("Testar 3D tema B (alternado)");
  await escolherTema(temas[2]);
  await rodar3D("Testar 3D tema C (3o tema)");
  await escolherTema(temas[0]);
  await rodar3D("Testar 3D tema A (apos 3o tema)");

  // 3) Tecla segurada, biblioteca, desfazer, refazer e tema DEPOIS de Testar
  // (estamos recém-saídos de Testar 3D)
  await escolherTema(temas[1]);
  await f("pos-testar: tema trocado");
  await tecla(p, "z");
  await f("pos-testar: tema desfeito");
  await tecla(p, "y");
  await f("pos-testar: tema refeito");

  const id = await ler(() => i160.escolher(1, 2, 0.35));
  const x0 = await ler((id) => i160.lugar(id), id);
  await apertar(p, "ArrowRight", 11);
  await f("pos-testar: seta segurada");
  const x1 = await ler((id) => i160.lugar(id), id);
  exigir(Math.abs(x1[0] - x0[0] - 120) < 1e-6, `pos-testar seta não andou 120: ${x0} -> ${x1}`);
  await soltarTecla(p, "ArrowRight");
  await f("pos-testar: seta solta");

  await apertar(p, "z", 11);
  await f("pos-testar: desfazer segurado");
  await soltarTecla(p, "z");
  exigir(Math.abs((await ler((id) => i160.lugar(id), id))[0] - x0[0]) < 1e-6, "pos-testar desfazer segurado não voltou");
  await apertar(p, "y", 4);
  await soltarTecla(p, "y");
  await f("pos-testar: refazer segurado");
  for (let k = 0; k < 5; k++) await tecla(p, "z");

  // Biblioteca depois de Testar (apaga 1 peça antes se precisar garantir < 200)
  await tecla(p, "Delete");
  await rodar(page, 1);
  exigir((await ler(() => i160.quantas())) < 200, "pista com >= 200 peças para teste da biblioteca");
  await clicar(p, '.ed-aba[data-grupo="Pista"]');
  await rodar(page, 1);
  const q = await ler(() => {
    const r = [...document.querySelectorAll(".ed-peca-h")].find((x) => !x.hidden && x.dataset.tipo === "reta").getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  const n0 = await ler(() => i160.quantas());
  await mouse(cdp, "mouseMoved", q);
  await mouse(cdp, "mousePressed", q, 1);
  for (let k = 1; k <= 8; k++) {
    await mouse(cdp, "mouseMoved", [q[0] + ((700 - q[0]) * k) / 8, q[1] + ((330 - q[1]) * k) / 8], 1);
    await rodar(page, 1);
  }
  exigir((await ler(() => i160.quantas())) === n0 + 1, "pos-testar biblioteca não trouxe peça");
  await f("pos-testar: biblioteca na mao");
  await mouse(cdp, "mouseReleased", [700, 330]);
  await mouse(cdp, "mouseMoved", longe);
  await f("pos-testar: biblioteca solta");
  await tecla(p, "z");
  await f("pos-testar: biblioteca desfeita");
  await tecla(p, "y");
  await f("pos-testar: biblioteca refeita");
  await tecla(p, "z");
  await tecla(p, "z"); // desfaz o Delete

  // 4) Dois zooms alternados com 1.000 bolinhas em 3D (atlas das bolinhas: RAIO=10.5 -> s<=48 para z<=2.1)
  await abrirTeste();
  await ler(() => {
    const campo = document.getElementById("teste-quantas");
    campo.value = "1000";
    campo.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await clicar(p, "#teste-recomecar");
  await page.waitForFunction(() => window.testeDoEditor.sim && window.testeDoEditor.sim.bolinhas.length === 1000, null, { polling: 50, timeout: 60000 });
  await rodar(page, 2);
  await modo("3d");
  await clicar(p, "#teste-largar");
  await mouse(cdp, "mouseMoved", longe);
  await ate(180);
  const bolinhas = await ler(() => testeDoEditor.sim.bolinhas.length);
  exigir(bolinhas === 1000, `esperava 1000 bolinhas, veio ${bolinhas}`);
  const mirarPelotao = async (z) => {
    await ler((zoom) => {
      const t = testeDoEditor, v = t.sim.bolinhas.filter((b) => b.viva);
      const b = v[v.length >> 1] || t.sim.bolinhas[0];
      Object.assign(t.cam, { x: b.x, y: b.y, zoom });
    }, z);
  };
  for (const [rotulo, z, passoAlvo] of [
    ["1000 bolinhas 3D zoom 0.55 (1a)", 0.55, 192],
    ["1000 bolinhas 3D zoom 1.05 (1a)", 1.05, 204],
    ["1000 bolinhas 3D zoom 0.55 (2a)", 0.55, 216],
    ["1000 bolinhas 3D zoom 1.05 (2a)", 1.05, 228],
    ["1000 bolinhas 3D zoom 1.45 (3o)", 1.45, 240],
    ["1000 bolinhas 3D zoom 0.55 (apos despejo)", 0.55, 252],
  ]) {
    await ate(passoAlvo);
    await mirarPelotao(z);
    await f(rotulo);
  }
  await modo("simples");
  await voltar();
  return { temas, bolinhas };
}

const lados = ["V", "C", "V2", "X", ...(o.mutante ? ["M"] : [])];
const srv = await servir(lados), { b, info } = await chrome(), r = {};
try {
  const fim = await Promise.allSettled(lados.map(async (lado) => {
    const t0 = Date.now(), p = await abrirPagina(b, srv, lado, dpr), l = [];
    p.plantar = lado === "X";
    let dados, parou = null;
    try { dados = await executar(p, l); }
    catch (e) { if (lado !== "M") throw new Error(`${lado}, depois de «${l.at(-1)?.nome}»: ${e.message}`); parou = e.message; }
    await new Promise((ok) => setTimeout(ok, 300));
    r[lado] = {
      l, dados, console: p.console, erros: p.erros,
      falhas: srv.pedidos.filter(([c, s]) => s !== 200 && c.startsWith(`/${lado}/`)).map(([c]) => c.replace(`/${lado}/`, "")),
    };
    anotar({
      lado, ...info, segundos: Math.round((Date.now() - t0) / 1000), dados, parou,
      pedidos: srv.pedidos.filter(([c]) => c.startsWith(`/${lado}/`)).length,
      falhas: r[lado].falhas, console: p.console, erros: p.erros,
      fotos: l.map(({ nome, sha, estado }) => ({ nome, sha, estado })),
    });
    await p.ctx.close();
  }));
  const ruins = fim.filter((x) => x.status === "rejected").map((x) => x.reason.message);
  if (ruins.length) throw new Error(ruins.join("\n"));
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
const c = {
  cenas: V.l.length, imagem: 0, estado: 0, ruidoImagem: 0, ruidoEstado: 0, pixel: 0,
  imagensDistintas: new Set(V.l.map((x) => x.sha)).size,
  mutante: r.M ? { cenas: r.M.l.length, imagem: 0, estado: 0, primeiras: [] } : undefined,
};
const ruins = [];
exigir(["C", "V2", "X"].every((k) => r[k].l.length === V.l.length), "lados com números de cenas diferentes");
if (o.png) mkdirSync(o.png, { recursive: true });
V.l.forEach((v, i) => {
  const q = (k) => r[k].l[i];
  const im = q("C").sha === v.sha, es = q("C").estado === v.estado;
  const ri = q("V2").sha === v.sha, re = q("V2").estado === v.estado;
  const px = q("X").sha !== q("C").sha;
  const dp = px ? diferenca(q("C").png, q("X").png) : null;
  const dx = dp && dp.caixa[0] <= 640 * dpr && dp.caixa[2] >= 640 * dpr && dp.caixa[1] <= 400 * dpr && dp.caixa[3] >= 400 * dpr ? dp.n : 0;
  c.imagem += im; c.estado += es; c.ruidoImagem += ri; c.ruidoEstado += re; c.pixel += dx > 0;
  const m = r.M?.l[i];
  if (m) {
    const mi = m.sha !== q("C").sha, me = m.estado !== q("C").estado;
    c.mutante.imagem += mi; c.mutante.estado += me;
    if ((mi || me) && c.mutante.primeiras.length < 3) c.mutante.primeiras.push(v.nome + (mi ? " (imagem)" : " (só estado)"));
  }
  const ruim = !(im && es && ri && re && dx > 0);
  if (ruim) ruins.push({ nome: v.nome, imagem: im, estado: es, ruidoImagem: ri, ruidoEstado: re, pixel: dx, VC: im ? null : diferenca(v.png, q("C").png), VV2: ri ? null : diferenca(v.png, q("V2").png), CX: dx > 0 ? undefined : dp });
  if (o.png && ruim) for (const k of ["V", "C", "V2", "X"]) writeFileSync(`${o.png}/extras-${o.pista}-${dpr}-${String(i).padStart(2, "0")}-${k}.png`, q(k).png);
});
c.dadosIguais = JSON.stringify(V.dados) === JSON.stringify(C.dados);
const passou = !ruins.length && c.dadosIguais && limpo.console && limpo.semErros && (!r.M || c.mutante.imagem > 0);
anotar({ resumo: c, ruins, limpo, passou });
console.log("extras", o.pista, "DPR", dpr, JSON.stringify(c), JSON.stringify(limpo), passou ? "PASSOU" : "REPROVOU", ruins.length ? JSON.stringify(ruins) : "");
process.exitCode = passou ? 0 : 1;
