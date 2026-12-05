// (02/12) Usa os dois pintores do editor. A simulação só anda antes da medição.
import { montarPista, PISTAS_OFICIAIS } from "./blocos.js";
import { assinatura, criarSimulacao, largar, liberar, passo } from "./fisica.js";
import { VISUAL_PADRAO, criarDesenho, desenharPistaPequena, desenharQuadro } from "./desenho.js";
import { desenharSimples, verPistaToda } from "./externo.js";
import RAPIER from "./rapier2d-compat-0.14.0.es.js";

const tela = document.getElementById("teste-tela"), ctx = tela.getContext("2d");
const teste = window.testeDoEditor;
const dpr = Math.min(2, devicePixelRatio);
const proximoQuadro = () => new Promise(requestAnimationFrame);
let modo, cam, desenhar, ultimaImagem, simulacao;
await RAPIER.init();
// A tela precisa aparecer para o Chromium rasterizar e compor cada quadro.
document.getElementById("teste-externo").hidden = false;

export function preparar({ pista, definicao, bolinhas, camera, passos, modo: m }) {
  const chave = `${pista}|${bolinhas}|${passos}`;
  if (simulacao !== chave) {
    if (teste.sim) liberar(teste.sim);
    teste.pista = montarPista(definicao ?? PISTAS_OFICIAIS[pista], { quantas: 1000 }).pista;
    teste.sim = criarSimulacao(RAPIER, teste.pista, { quantas: bolinhas, semente: 123456789 });
    teste.sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
    largar(teste.sim);
    for (let i = 0; i < passos; i++) passo(teste.sim);
    simulacao = chave;
  }
  tela.width = Math.round(innerWidth * dpr);
  tela.height = Math.round(innerHeight * dpr);
  verPistaToda();
  if (camera !== "toda") {
    const [x, y] = camera === "cano"
      ? teste.pista.canhoes[0].de
      : [teste.sim.bolinhas.find(b => b.viva).x, teste.sim.bolinhas.find(b => b.viva).y];
    Object.assign(teste.cam, { x, y, zoom: 0.9 });
  }
  cam = { ...teste.cam };
  modo = m;
  teste.desenho = modo === "3d" ? criarDesenho(teste.pista, { ...VISUAL_PADRAO, tema: teste.pista.tema }) : null;
  desenhar = modo === "3d"
    ? (fracao, agora) => desenharQuadro(teste.desenho, ctx, teste.cam, tela.width, tela.height, dpr, teste.sim, fracao, agora)
    : (fracao, agora) => desenharSimples(teste.sim, fracao, dpr, agora, ctx);
  return { assinatura: assinatura(teste.sim), vivas: teste.sim.bolinhas.filter(b => b.viva).length, pose: cam };
}

export async function miniaturas() {
  const tela = document.createElement("canvas");
  const w = tela.width = 256, h = tela.height = 144;
  const g = tela.getContext("2d"), amostras = [];
  for (const [id, definicao] of Object.entries(PISTAS_OFICIAIS)) for (const tema of ["classico", "neon"]) {
    const { pista } = montarPista({ ...definicao, tema }, { quantas: 1000 });
    for (const rodada of [1, 2]) {
      tela.width = w;
      desenharPistaPequena(g, pista, w, h, 6, definicao);
      const bytes = g.getImageData(0, 0, w, h).data;
      const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)).toHex();
      amostras.push({ id, tema, rodada, hash });
    }
  }
  return amostras;
}

const zoomDoAtlas = i => i % 2 ? 0.85 : 1.025;

export async function medir(quadros, aquecer, mover = false, zoomAlternado = false) {
  const cpu = [], raf = [];
  let anterior = await proximoQuadro();
  for (let i = -aquecer; i < quadros; i++) {
    const agora = 1050 + i * (1000 / 60);
    if (mover) teste.cam.x = cam.x + 35 * Math.sin(i / 20);
    if (zoomAlternado) teste.cam.zoom = zoomDoAtlas(i);
    const inicio = performance.now();
    desenhar(0.375, agora);
    const fim = performance.now();
    const seguinte = await proximoQuadro();
    if (i >= 0) { cpu.push(fim - inicio); raf.push(seguinte - anterior); }
    anterior = seguinte;
  }
  return { cpu, raf };
}

export async function medirPreparo(quadros, aquecer) {
  const { liberarDesenho } = await import("./desenho.js");
  const texturas = [], atlas = [], miniaturas = [];
  const mini = document.createElement("canvas");
  mini.width = 256; mini.height = 144;
  const g = mini.getContext("2d");
  const pista = teste.pista;
  for (let i = -aquecer; i < quadros; i++) {
    await proximoQuadro();
    const inicio = performance.now();
    const d = criarDesenho(pista, { ...VISUAL_PADRAO, tema: pista.tema });
    // Lê um pixel de cada textura para incluir seu custo de rasterização.
    for (const c of [d.texturaDoChao, d.texturaDoCenario, d.manchasDoChao]) c?.getContext("2d").getImageData(0, 0, 1, 1);
    const texturasMs = performance.now() - inicio;
    liberarDesenho(d);
    mini.width = 256;
    const inicioMini = performance.now();
    desenharPistaPequena(g, pista, 256, 144, 6, pista);
    g.getImageData(0, 0, 256, 144);
    const miniaturasMs = performance.now() - inicioMini;
    const inicioAtlas = performance.now();
    teste.cam.zoom = zoomDoAtlas(i);
    desenhar(.375, 1800);
    const atlasMs = performance.now() - inicioAtlas;
    if (i >= 0) { texturas.push(texturasMs); atlas.push(atlasMs); miniaturas.push(miniaturasMs); }
  }
  return { texturas, atlas, miniaturas };
}

export async function imagem(fracao, agora, dx, dy, zoom, quadros) {
  Object.assign(teste.cam, { x: cam.x + dx, y: cam.y + dy, zoom: cam.zoom * zoom });
  // O orçamento de ladrilhos usa o relógio da máquina. Nas fotos,
  // aplica a mesma sequência de tempos às duas câmeras.
  const agoraReal = performance.now.bind(performance);
  performance.now = () => agora;
  try {
    if (modo === "3d" && quadros > 1) {
      desenhar(fracao, agora);
      performance.now = () => agora + 135;
      for (let i = 1; i < quadros - 1; i++) desenhar(fracao, agora);
    }
    desenhar(fracao, agora);
  } finally {
    performance.now = agoraReal;
  }
  // Uma tela de leitura nova mantém o canvas medido no seu backend original.
  const copia = new OffscreenCanvas(tela.width, tela.height);
  const g = copia.getContext("2d", { willReadFrequently: true });
  g.drawImage(tela, 0, 0);
  const { data } = g.getImageData(0, 0, copia.width, copia.height);
  ultimaImagem = copia;
  const hash = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join("");
}

export async function png() {
  const blob = await ultimaImagem.convertToBlob();
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(leitor.result);
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(blob);
  });
}

export async function diferenca(antes, depois) {
  const { width: w, height: h } = tela;
  const g = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true });
  const ler = async url => {
    const bitmap = await createImageBitmap(await (await fetch(url)).blob());
    g.clearRect(0, 0, w, h);
    g.drawImage(bitmap, 0, 0);
    bitmap.close();
    return g.getImageData(0, 0, w, h).data;
  };
  const a = await ler(antes), b = await ler(depois);
  let pixels = 0, maior = 0;
  for (let i = 0; i < a.length; i += 4) {
    const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]),
                       Math.abs(a[i + 2] - b[i + 2]), Math.abs(a[i + 3] - b[i + 3]));
    if (d) { pixels++; maior = Math.max(maior, d); }
  }
  return { pixels, percentual: 100 * pixels / (w * h), maior };
}

export async function fontes(quadros) {
  const orig = ctx.drawImage, d = teste.desenho;
  const fontes = new Map([
    [d.sombraDaPlataforma.canvas, "sombra da plataforma"],
    [d.sombraDeContato.canvas, "sombra de contato"],
    [d.atlas?.canvas, "atlas"],
    ...[...d.topos.values()].map(t => [t, "topo dos postes"]),
    ...[...d.ladrilhos.values()].map(t => [t.canvas, "ladrilho"]),
    ...[...(d.turbosGuardados?.values() || [])].flatMap(t => t.fases.filter(Boolean).map(f => [f, "turbo"])),
  ]);
  const tempos = new Map();
  ctx.drawImage = function (fonte, ...args) {
    const a = performance.now();
    orig.call(this, fonte, ...args);
    const ms = performance.now() - a;
    const tipo = fontes.get(fonte) || `outro ${fonte.width}×${fonte.height}`;
    const r = tempos.get(tipo) || { chamadas: 0, ms: 0 };
    r.chamadas++; r.ms += ms;
    tempos.set(tipo, r);
  };
  try {
    await medir(quadros, 0);
    return [...tempos].sort((a, b) => b[1].ms - a[1].ms);
  } finally { delete ctx.drawImage; }
}
