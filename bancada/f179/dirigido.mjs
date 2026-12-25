// F179: provas dirigidas em Node — contagem 61 vs 16 (turbo.comprimento), histórico exato no Ctrl+Z passo a passo,
// cobertura de todos os 25 tipos de bloco e todos os parâmetros de barra, giro (com e sem solto) e encaixe no meio.
// uso: node bancada/f179/dirigido.mjs [arvore=C]
import assert from "node:assert/strict";
import { semInternos } from "./normal.mjs";
import { definicaoDaPista } from "./pistas.mjs";

let montagens = 0;
globalThis.montou = () => { montagens++; };

const { carregar, despachar, emCima, focoAtual, ids, relogio, resumo } = await import("./dom.mjs");

function proximoValor(faixa, key) {
  const min = Number(faixa.min), max = Number(faixa.max), step = Number(faixa.step) || 1;
  const atual = Number(faixa.value);
  const dec = (String(faixa.step).split(".")[1] || "").length;
  const fix = (x) => Number(Math.min(max, Math.max(min, x)).toFixed(dec));
  const p10 = Math.max(step, Math.round(((max - min) / 10) / step) * step);
  if (key === "ArrowRight" || key === "ArrowUp") return fix(atual + step);
  if (key === "ArrowLeft" || key === "ArrowDown") return fix(atual - step);
  if (key === "PageUp") return fix(atual + p10);
  if (key === "PageDown") return fix(atual - p10);
  if (key === "End") return max;
  if (key === "Home") return min;
  return atual;
}

function teclaNaBarra(faixa, key, repeat = false) {
  despachar("keydown", { key, repeat, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }, faixa);
  if (faixa.disabled) return false;
  const antes = Number(faixa.value), depois = proximoValor(faixa, key);
  if (depois !== antes) {
    faixa.value = String(depois);
    despachar("input", { bubbles: true }, faixa);
    despachar("change", { bubbles: true }, faixa);
    return true;
  }
  return false;
}

function abrirBarra(E, blocoId, paramId) {
  E.marcados = new Set([blocoId]);
  E.opcaoAberta = { bloco: blocoId, param: paramId };
  E.mostrarPainel();
  const faixa = ids["ed-opcoes-lado"].querySelector(`[data-param="${paramId}"] input[type=range]`);
  assert.ok(faixa && faixa.tagName === "INPUT" && faixa.type === "range", `barra não encontrada: bloco=${blocoId} param=${paramId}`);
  faixa.focus();
  return faixa;
}

const arvore = process.argv[2] || "C";
const { E, B } = await carregar(arvore);

function snapshot(E) {
  return resumo({
    blocos: E.rascunho.blocos,
    tema: E.rascunho.tema,
    analise: semInternos(E),
    historico: E.historico,
    refeitos: E.refeitos,
    fotoAtual: E.fotoAtual,
    painel: emCima(),
    foco: focoAtual(),
    setas: E.setas,
    ancora: E.ancora,
  });
}

// 1. Contagem dirigida em turbo.comprimento (140 passos) de cima1: 1 toque + 60 repetições, 1 quadro a cada 4 -> V=61, C=16
E.abrirDefinicao(structuredClone(definicaoDaPista(B, "cima1")));
const turbo = E.rascunho.blocos.find((b) => b.tipo === "turbo");
const fTurbo = abrirBarra(E, turbo.id, "comprimento");
fTurbo.value = String(fTurbo.min);
despachar("input", { bubbles: true }, fTurbo);
despachar("change", { bubbles: true }, fTurbo);
montagens = 0;
teclaNaBarra(fTurbo, "ArrowRight", false);
const toque = montagens;
for (let k = 1; k <= 60; k++) {
  teclaNaBarra(fTurbo, "ArrowRight", true);
  if (k % 4 === 0) { relogio.agora += 17; E.quadro(relogio.agora); }
}
const focoAposSegurar = focoAtual();
despachar("keyup", { key: "ArrowRight" }, fTurbo);
const contagemCima1 = {
  toque,
  montagens,
  passos: E.historico.length,
  valorFinal: Number(fTurbo.value),
  focoMantido: document.activeElement === fTurbo,
  focoAposSegurar,
  snap: snapshot(E),
};

// Desfazer passo a passo os 62 passos (1 de ir ao min + 61 da seta)
fTurbo.blur();
const passosDesfeitos = [];
while (E.historico.length) {
  E.desfazer(false);
  passosDesfeitos.push(resumo(E.rascunho.blocos));
}

// 2. Giro repetido: (a) curva em cima1 (acusa E2: giro sem zerar) e (b) turbo_solto (acusa E2 e E3: centroDe velho)
E.abrirDefinicao(structuredClone(definicaoDaPista(B, "cima1")));
const curva = E.rascunho.blocos.find((b) => b.tipo === "curva");
const fGiroCurva = abrirBarra(E, curva.id, "giro");
montagens = 0;
teclaNaBarra(fGiroCurva, "ArrowRight", false);
for (let k = 1; k <= 12; k++) teclaNaBarra(fGiroCurva, "ArrowRight", true);
const montagensGiroCurva = montagens;
despachar("keyup", { key: "ArrowRight" }, fGiroCurva);
const giroCurvaSnap = snapshot(E);

E.abrirDefinicao(structuredClone(definicaoDaPista(B, "todos-blocos-fechado")));
const ts = E.rascunho.blocos.find((b) => b.tipo === "turbo_solto");
const fGiroTS = abrirBarra(E, ts.id, "giro");
montagens = 0;
teclaNaBarra(fGiroTS, "ArrowRight", false);
for (let k = 1; k <= 20; k++) teclaNaBarra(fGiroTS, "ArrowRight", true);
const montagensGiroTS = montagens;
despachar("keyup", { key: "ArrowRight" }, fGiroTS);
const giroTSSnap = snapshot(E);

// 3. Encaixe no meio da repetição (encaixe-meio: curva solta em degrau 3 = 740 px; degrau 1 -> 2 -> 3 encaixa -> 4 arrasta)
E.abrirDefinicao(structuredClone(definicaoDaPista(B, "encaixe-meio")));
const retaEM = E.rascunho.blocos.find((b) => b.tipo === "reta");
const fEM = abrirBarra(E, retaEM.id, "comprimento");
montagens = 0;
teclaNaBarra(fEM, "ArrowRight", false);   // 60 -> 400 (longe da curva)
for (let k = 1; k <= 3; k++) teclaNaBarra(fEM, "ArrowRight", true);   // 400 -> 740 (encaixa!) -> 1080 (arrasta!) -> 1420 (arrasta!)
const montagensEncaixeMeio = montagens;
despachar("keyup", { key: "ArrowRight" }, fEM);
const encaixeMeioSnap = snapshot(E);

// 4. Varredura exaustiva de TODOS os 25 tipos de bloco e TODOS os parâmetros de barra + 8 teclas
const tiposCobertos = new Set(), paramsCobertos = new Set();
const TECLAS = ["ArrowRight", "ArrowUp", "PageUp", "ArrowLeft", "ArrowDown", "PageDown", "End", "Home"];
const varredura = {};
for (const nomePista of ["todos-blocos-fechado", "todos-blocos-juncao"]) {
  E.abrirDefinicao(structuredClone(definicaoDaPista(B, nomePista)));
  for (const b of [...E.rascunho.blocos]) {
    const def = B.BLOCOS[b.tipo];
    tiposCobertos.add(b.tipo);
    const lista = [...def.params.filter((p) => !p.fixo && !p.botao && !p.opcoes), ...(def.semGiro ? [] : [{ id: "giro" }])];
    for (const c of lista) {
      paramsCobertos.add(`${b.tipo}.${c.id}`);
      const faixa = abrirBarra(E, b.id, c.id);
      const t0 = montagens;
      teclaNaBarra(faixa, "ArrowRight", false);
      for (const t of TECLAS) teclaNaBarra(faixa, t, true);
      const mAntesSoltar = montagens - t0;
      despachar("keyup", { key: "Home" }, faixa);
      relogio.agora += 17; E.quadro(relogio.agora);
      varredura[`${nomePista}:${b.tipo}:${c.id}`] = { snap: snapshot(E), mAntesSoltar, mTotal: montagens - t0 };
    }
  }
}

const todosOsTipos = Object.keys(B.BLOCOS).sort();
const faltando = todosOsTipos.filter((t) => !tiposCobertos.has(t));
assert.equal(faltando.length, 0, "tipos faltando: " + faltando.join(","));

console.log(JSON.stringify({
  arvore,
  contagemCima1,
  passosDesfeitos: { n: passosDesfeitos.length, hash: resumo(passosDesfeitos) },
  giroCurva: { montagens: montagensGiroCurva, snap: giroCurvaSnap },
  giroTurboSolto: { montagens: montagensGiroTS, snap: giroTSSnap },
  encaixeMeio: { montagens: montagensEncaixeMeio, snap: encaixeMeioSnap },
  cobertura: { tipos: tiposCobertos.size, params: paramsCobertos.size },
  varreduraHash: resumo(Object.fromEntries(Object.entries(varredura).map(([k, v]) => [k, v.snap]))),
  agrupados: Object.entries(varredura).filter(([, v]) => v.mAntesSoltar === 1).length,
  naoAgrupados: Object.entries(varredura).filter(([, v]) => v.mAntesSoltar > 1).length,
}));
