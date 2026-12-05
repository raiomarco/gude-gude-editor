import * as Editor from "./editor.js";
import * as B from "./blocos.js";
import * as F from "./fisica.js";
import * as D from "./desenho.js";
import * as E from "./externo.js";
import R from "./rapier2d-compat-0.14.0.es.js";
import { prepararQueda, pistaSimples } from "./bancada/queda/queda.mjs";
import { aplicar, retratar } from "./bancada/janela/f31/retrato.mjs";

await R.init();
const teste = window.testeDoEditor;
const tela = document.getElementById("teste-tela");
const raf = () => new Promise(requestAnimationFrame);
const imp = nome => import("./" + nome);
const lerPista = async id => {
  const pasta = id === "portal-e-encontro" ? "pistas-teste" : "pistas-estresse";
  const resposta = await fetch(`./bancada/${pasta}/${id}.json`);
  if (!resposta.ok) throw Error(`Pista ausente: ${id}`);
  return resposta.json();
};
let caso, pista, sim, agenda, pose, poseToda, tempo, quadro, gravacao;
const gravacoes = new Map();
const montagens = new Map();

function posicionar(i, emMedicao) {
  Object.assign(teste.cam, caso.camera === "toda" ? poseToda : pose);
  if (!emMedicao) return;
  if (caso.camera === "arrasto") {
    teste.cam.x += i * 21;
    teste.cam.y -= i * 12;
  } else if (caso.camera === "zoom") {
    const degrau = Math.floor(Math.min(i, caso.fixarZoomApos ?? i) / 3) % 12;
    teste.cam.zoom *= 1.15 ** (degrau <= 6 ? degrau : 12 - degrau);
  }
}

async function montar(c, definicao, chave) {
  if (c.queda) {
    if (!montagens.has(chave)) montagens.set(chave, {});
    ({ pista, sim, agenda } = await prepararQueda(imp, lerPista, c.pista, c.n,
      { primeiraQueda: 5, intervalo: c.intervalo }, montagens.get(chave)));
  } else {
    const analise = B.montarPista(definicao, { quantas: 1000 });
    if (!analise.ok) throw Error(JSON.stringify(analise.erros.slice(0, 3)));
    pista = analise.pista;
    sim = F.criarSimulacao(R, pista, { quantas: c.n, semente: 123456789 });
    agenda = null;
  }
  if (sim.bolinhas.length !== c.n) throw Error(`Esperava ${c.n} bolinhas`);
  sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
  F.largar(sim);
  for (let i = 0; i < (c.queda ? 71 : 60); i++) F.passo(sim);
  const viva = sim.bolinhas.find(b => b.viva);
  const [x, y] = agenda ? agenda.foco() : [viva.x, viva.y];
  pose = { x, y, zoom: c.queda ? 0.55 : 0.85 };
}

function avancar(i) {
  F.passo(sim);
  const corte = !!agenda?.avancar(sim, F, i, true);
  const queda = agenda?.quadro(sim, i);
  return { corte, queda };
}

function gravar(quantos) {
  const inicial = retratar(sim), assinaturaInicial = F.assinatura(sim);
  const quadros = [];
  for (let i = 1; i <= quantos; i++) {
    const a = performance.now();
    const { corte, queda } = avancar(i);
    const fisicaGravada = performance.now() - a;
    if (queda) {
      queda.caidos = new Set(queda.caidos);
      queda.hora = new Map(queda.hora);
    }
    quadros.push({ corte, queda, fisicaGravada, estado: retratar(sim) });
  }
  const dados = { inicial, assinaturaInicial, pose, quadros, cortes: agenda?.caidos.size || 0,
    assinatura: F.assinatura(sim), vivas: sim.bolinhas.filter(b => b.viva).length };
  F.liberar(sim);
  return dados;
}

export async function preparar(c, aquecer, quantos, vivo, prova = false) {
  caso = c;
  const chave = [c.pista, c.n, c.queda].join("/");
  const definicao = B.PISTAS_OFICIAIS[c.pista] || await lerPista(c.pista);
  if (vivo || !gravacoes.has(chave)) await montar(c, definicao, chave);
  let assinatura;
  if (vivo) {
    gravacao = null;
    assinatura = F.assinatura(sim);
  } else {
    if (!gravacoes.has(chave)) gravacoes.set(chave, gravar(quantos));
    gravacao = gravacoes.get(chave);
    pose = gravacao.pose;
    pista = gravacao.inicial.pista;
    sim = {};
    aplicar(gravacao.inicial, sim);
    assinatura = gravacao.assinaturaInicial;
  }
  teste.pista = pista;
  if (!vivo && c.queda && c.modo === "simples" && Editor.prepararRecorteDoSimples) sim.blocosCaidos = new Set();
  teste.sim = sim;
  teste.modo = c.modo;
  teste.aceitouLento = true;
  teste.pausado = true;
  teste.acumulado = F.PASSO * 0.375;
  E.interfaceA7(definicao.nome || c.pista);
  if (tela.width !== 1280 * c.dpr || tela.height !== 720 * c.dpr) throw Error("Canvas com tamanho inesperado");
  poseToda = { ...teste.cam };
  if (c.modo === "3d") teste.desenho = D.criarDesenho(pista, { ...D.VISUAL_PADRAO, tema: pista.tema });
  tempo = 1800;
  for (let i = 0; i < aquecer; i++) {
    await raf();
    posicionar(0, false);
    pintar(prova);
    tempo += 1000 / 60;
  }
  window.a7Partes?.fechar();
  quadro = 0;
  return { assinatura, passos: sim.passos, pose, poseToda, dpr: devicePixelRatio,
    pecas: Object.fromEntries(["postes", "paredes", "turbos", "canhoes", "portais", "funis"].map(k => [k, pista[k]?.length || 0])) };
}

function pintar(prova) {
  if (!prova) return E.desenharQuadroDoTeste(tempo);
  Object.defineProperty(performance, "now", { configurable: true, value: () => tempo });
  try { E.desenharQuadroDoTeste(tempo); }
  finally { delete performance.now; }
}

export function conferirCaminhos() {
  if (!Editor.prepararRecorteDoSimples || !caso.queda || caso.modo !== "simples") return 0;
  const cortes = gravacao.quadros.filter(q => q.corte).map(q => q.queda.caidos);
  const Nativo = window.Path2D;
  class Caminho extends Nativo {
    constructor(origem) {
      super(origem);
      this.comandos = origem ? [...origem.comandos] : [];
    }
    addPath(outro) { for (const comando of outro.comandos) this.comandos.push(comando); }
  }
  for (const comando of ["moveTo", "lineTo", "closePath", "arc"]) {
    Caminho.prototype[comando] = function (...args) { this.comandos.push([comando, ...args]); };
  }
  const comandos = p => {
    const c = Editor.caminhosDaPista(p);
    return [c.pisos.comandos, c.paredes.comandos, c.postes.comandos, c.obstaculos.map(o => o.comandos)];
  };
  try {
    window.Path2D = Caminho;
    const recortar = Editor.prepararRecorteDoSimples({ ...pista });
    for (const [i, caidos] of cortes.entries()) {
      const incremental = comandos(recortar(caidos));
      const completo = comandos(pistaSimples(pista, caidos));
      if (JSON.stringify(incremental) !== JSON.stringify(completo)) {
        throw Error(`Comandos de caminho diferentes depois do corte ${i + 1}`);
      }
    }
    return cortes.length;
  } finally { window.Path2D = Nativo; }
}

async function pixels() {
  const copia = new OffscreenCanvas(tela.width, tela.height);
  const ctx = copia.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(tela, 0, 0);
  const rgba = ctx.getImageData(0, 0, copia.width, copia.height).data;
  return new Uint8Array(await crypto.subtle.digest("SHA-256", rgba)).toHex();
}

function dispararEntrada(i) {
  const centroX = innerWidth / 2, centroY = innerHeight / 2;
  if (caso.camera === "arrasto") {
    teste.arraste = { sx: centroX, sy: centroY, x: pose.x, y: pose.y };
    tela.dispatchEvent(new PointerEvent("pointermove", {
      clientX: centroX - i * 21 * pose.zoom, clientY: centroY + i * 12 * pose.zoom,
    }));
    teste.arraste = null;
  } else if (caso.camera === "zoom" && i && i % 3 === 0) {
    const degrau = Math.floor(i / 3) % 12;
    tela.dispatchEvent(new WheelEvent("wheel", { cancelable: true,
      deltaY: degrau > 0 && degrau <= 6 ? -100 : 100, clientX: centroX, clientY: centroY }));
  }
}

export async function medir(quantos, perfil, prova = false, eventos = false) {
  const quadros = [], hashes = [], estadosVisuais = [];
  let anterior = await raf();
  for (; quadro < quantos; quadro++) {
    let entrada;
    if (eventos) {
      const inicioEntrada = performance.now();
      dispararEntrada(quadro);
      entrada = performance.now() - inicioEntrada;
    } else posicionar(quadro, true);
    if (perfil) performance.mark("a7-quadro");
    const inicio = performance.now();
    const dado = gravacao ? gravacao.quadros[quadro] : avancar(quadro + 1);
    if (gravacao) aplicar(dado.estado, sim);
    const { corte, queda, fisicaGravada } = dado;
    if (corte && caso.modo === "simples") {
      if (Editor.prepararRecorteDoSimples) {
        if (gravacao) sim.blocosCaidos = queda.caidos;
      } else teste.pista = pistaSimples(pista, queda.caidos);
    }
    if (teste.desenho) teste.desenho.queda = queda;
    if (perfil) performance.mark("a7-desenho");
    const pintor = performance.now();
    if (prova) { window.f31Camada = null; window.f31Turbos = []; }
    pintar(prova);
    const fim = performance.now();
    if (perfil) performance.mark("a7-fim");
    if (teste.modo !== caso.modo) throw Error("Fallback inesperado do 3D");
    const partes = perfil ? window.a7Partes?.fechar() : undefined;
    if (prova && [1, 5, 7, 13, 14, 15, 21, 22, 23, 29, 30, 31, 39, quantos].includes(quadro + 1)) hashes.push(await pixels());
    if (prova) estadosVisuais.push({ camada: window.f31Camada, turbos: window.f31Turbos });
    tempo += 1000 / 60;
    const seguinte = await raf();
    quadros.push({ principal: fim - inicio + (entrada || 0), entrada, fisica: pintor - inicio, fisicaGravada, desenho: fim - pintor,
      raf: seguinte - anterior, corte, tremendo: queda?.tremendo.length || 0, partes });
    anterior = seguinte;
  }
  if (perfil) performance.mark("a7-posterior");
  return { quadros, ...(prova && { hashes, estadosVisuais }), cortes: gravacao?.cortes ?? (agenda?.caidos.size || 0),
    assinatura: gravacao?.assinatura ?? F.assinatura(sim),
    vivas: gravacao?.vivas ?? sim.bolinhas.filter(b => b.viva).length };
}

export function liberar() {
  if (teste.desenho) D.liberarDesenho(teste.desenho);
  if (!gravacao) F.liberar(sim);
  teste.desenho = teste.sim = teste.pista = sim = pista = agenda = null;
  tela.width = tela.width;
}
