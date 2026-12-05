import { montarPista, PISTAS_OFICIAIS } from "/blocos.js";
import { assinatura, criarSimulacao, largar, liberar, RAIO, passo } from "/fisica.js";
import { criarDesenho, liberarDesenho, VISUAL_PADRAO } from "/desenho.js";
import { desenharSimples, desenharVistaDoTeste, verPistaToda } from "/externo.js";
import RAPIER from "/rapier2d-compat-0.14.0.es.js";

const teste = window.testeDoEditor, tela = document.getElementById("teste-tela");
const dpr = Math.min(2, devicePixelRatio), semente = 123456789;
const raf = () => new Promise(requestAnimationFrame);
const mediana = (valores) => [...valores].sort((a, b) => a - b)[Math.floor(valores.length / 2)];
let anterior;
await RAPIER.init();
document.getElementById("teste-externo").hidden = false;
document.querySelectorAll("#teste-externo > :not(canvas)").forEach(e => { e.style.visibility = "hidden"; });
tela.width = Math.round(innerWidth * dpr);
tela.height = Math.round(innerHeight * dpr);

export async function alternar(ativo) {
  const { alternarBolinhasDoSpike } = await import("/externo.js");
  alternarBolinhasDoSpike(ativo);
}

export function preparar({ pista, bolinhas, camera, modo, passos }) {
  const chave = [pista, bolinhas, passos].join("/");
  if (chave !== anterior?.chave) {
    if (teste.sim) liberar(teste.sim);
    teste.pista = montarPista(PISTAS_OFICIAIS[pista], { quantas: bolinhas }).pista;
    teste.sim = criarSimulacao(RAPIER, teste.pista, { quantas: bolinhas, semente });
    if (teste.sim.bolinhas.length !== bolinhas) throw new Error("Largada sem capacidade");
    teste.sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
    largar(teste.sim);
    const fisica = [];
    for (let i = 0; i < passos; i++) {
      const inicio = performance.now();
      passo(teste.sim);
      fisica.push(performance.now() - inicio);
    }
    anterior = { chave, fisica, assinatura: assinatura(teste.sim) };
  }
  if (teste.desenho) liberarDesenho(teste.desenho);
  teste.modo = modo;
  teste.desenho = modo === "3d" ? criarDesenho(teste.pista, { ...VISUAL_PADRAO, tema: teste.pista.tema }) : null;
  const vivas = teste.sim.bolinhas.filter(b => b.viva);
  verPistaToda();
  if (camera === "perto") {
    Object.assign(teste.cam, { x: mediana(vivas.map(b => b.x)), y: mediana(vivas.map(b => b.y)), zoom: 0.9 });
  }
  const { x, y, zoom } = teste.cam;
  const visiveis = vivas.filter(b => Math.abs(b.x - x) <= innerWidth / 2 / zoom + RAIO &&
    Math.abs(b.y - y) <= innerHeight / 2 / zoom + RAIO).length;
  return { ...anterior, visiveis, vivas: vivas.length, cam: { x, y, zoom } };
}

export async function prepararOclusao(peca) {
  const portal = peca === "portal";
  const def = portal ? await (await fetch("/bancada/pistas-teste/portal-e-encontro.json")).json() : PISTAS_OFICIAIS.cima4;
  teste.pista = montarPista(def).pista;
  if (teste.sim) liberar(teste.sim);
  if (teste.desenho) liberarDesenho(teste.desenho);
  teste.sim = criarSimulacao(RAPIER, teste.pista, { quantas: 64, semente });
  teste.modo = "3d";
  teste.desenho = criarDesenho(teste.pista, { ...VISUAL_PADRAO, tema: teste.pista.tema });
  const [x, y] = peca === "pinos" ? teste.pista.postes[0] : portal ? teste.pista.portais[0].centro
    : teste.pista.canhoes[0].de.map((n, i) => n - teste.pista.canhoes[0].dir[i] * 100);
  teste.sim.bolinhas.forEach((b, i) => {
    b.x = b.ax = x + (i % 8 - 3.5) * 23;
    b.y = b.ay = y + (Math.floor(i / 8) - 3.5) * 23;
    b.skin = 1 + i % 5;
    b.g = b.ag = i * 0.1;
  });
  Object.assign(teste.cam, { x, y, zoom: 0.9 });
  await fotoOclusao(55);
}

export async function fotoOclusao(quadros) {
  for (let i = 0; i < quadros; i++) {
    await raf();
    desenharVistaDoTeste(teste.sim, 0.375, dpr, 2500);
  }
  await raf();
  await raf();
}

export async function medir(quadros, aquecer, trace = false) {
  const custos = [], bolinhas = [], cadencia = [];
  let anterior = await raf();
  for (let i = -aquecer; i < quadros; i++) {
    medirBolinhas = null;
    const inicio = performance.now();
    if (trace) performance.mark(`gude:inicio:${i}`);
    desenharVistaDoTeste(teste.sim, 0.375, dpr, 2500 + i * (1000 / 60));
    if (trace) performance.mark(`gude:fim:${i}`);
    const fim = performance.now();
    const seguinte = await raf();
    if (i >= 0) {
      if (medirBolinhas === null) throw new Error("Seção das bolinhas não instrumentada");
      custos.push(fim - inicio);
      bolinhas.push(medirBolinhas);
      cadencia.push(seguinte - anterior);
    }
    anterior = seguinte;
  }
  if (trace) performance.mark("gude:ultimo-raf");
  desenharVistaDoTeste(teste.sim, 0.375, dpr, 2500);
  await raf();
  await raf();
  return { custos, cpuBolinhas: bolinhas, cadencia };
}

export async function medirGpu(quadros = 25) {
  const amostras = [], fila = [];
  let extensao, contexto;
  window.sondarGpuDasBolinhas = gl => {
    contexto = gl;
    extensao ??= gl.getExtension("EXT_disjoint_timer_query_webgl2");
    if (!extensao) return;
    const query = gl.createQuery();
    gl.beginQuery(extensao.TIME_ELAPSED_EXT, query);
    return () => { gl.endQuery(extensao.TIME_ELAPSED_EXT); fila.push(query); };
  };
  try {
    for (let i = 0; i < quadros || (fila.length && i < quadros + 15); i++) {
      await raf();
      if (i < quadros) desenharVistaDoTeste(teste.sim, 0.375, dpr, 2500 + i * 1000 / 60);
      if (!extensao) return [];
      while (fila.length && contexto.getQueryParameter(fila[0], contexto.QUERY_RESULT_AVAILABLE)) {
        const query = fila.shift();
        if (!contexto.getParameter(extensao.GPU_DISJOINT_EXT)) {
          amostras.push(contexto.getQueryParameter(query, contexto.QUERY_RESULT) / 1e6);
        }
        contexto.deleteQuery(query);
      }
    }
    return amostras;
  } finally {
    delete window.sondarGpuDasBolinhas;
    for (const query of fila) contexto.deleteQuery(query);
  }
}

let medirBolinhas;
window.medirBolinhasDoSpike = ms => { medirBolinhas = ms; };
