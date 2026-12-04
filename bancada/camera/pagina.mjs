// F25: o Testar recebe os gestos. Só o relógio da simulação é controlado pela bancada.
import * as B from "./blocos.js";
import * as F from "./fisica.js";
import * as D from "./desenho.js";
import { desenharSimples, verPistaToda } from "./externo.js";
import R from "./rapier2d-compat-0.14.0.es.js";
import { agendar } from "/bancada/queda/agendador.mjs";

const teste = window.testeDoEditor;
window.selecoesDaBancada = [];
const tela = document.getElementById("teste-tela");
const ctx = tela.getContext("2d");
const dpr = Math.min(2, devicePixelRatio);
const semente = 123456789;
const dt = 1000 / 60;
const proximoQuadro = () => new Promise(requestAnimationFrame);
const relogio = performance.now.bind(performance);
const eventos = { wheel: 0, pointermove: 0 };
let inicioDaEntrada = 0, custoDaEntrada = 0;
for (const tipo of Object.keys(eventos)) {
  tela.addEventListener(tipo, () => { inicioDaEntrada = relogio(); }, true);
  tela.addEventListener(tipo, () => {
    custoDaEntrada += relogio() - inicioDaEntrada;
    eventos[tipo]++;
  });
}
document.getElementById("teste-externo").hidden = false;
await R.init();

let agenda, caiu, modo, prova, quadro, anterior, lider, desenho, leitura, eventoAnterior;
const centro = b => b.caminho[Math.floor(b.caminho.length / 2)] ?? b.fim.p;
const pose = () => [teste.cam.x, teste.cam.y, teste.cam.zoom];
const projetar = ([x, y]) => [
  Math.round(Math.max(60, Math.min(innerWidth - 60, innerWidth / 2 + (x - teste.cam.x) * teste.cam.zoom))),
  Math.round(Math.max(105, Math.min(innerHeight - 60, innerHeight / 2 + (y - teste.cam.y) * teste.cam.zoom))),
];
function alvoDoZoom() {
  const b = teste.sim.bolinhas.find(b => b.id === lider);
  return projetar(b?.viva ? [b.x, b.y] : centro(teste.pista.blocos[0]));
}

export function enquadramento() {
  const vivas = teste.sim.bolinhas.filter(b => b.viva);
  lider = vivas.map(b => [b.id, B.distanciaNoCaminho(teste.pista, [b.x, b.y])])
    .sort((a, b) => b[1] - a[1])[0]?.[0];
  const blocos = teste.pista.blocos;
  const pontos = [0.2, 0.75].map(f => projetar(centro(blocos[Math.floor(f * (blocos.length - 1))])));
  return { toda: pose(), pontos, lider, alvo: alvoDoZoom() };
}

export function posicionar(roteiro) {
  if (roteiro === "pan") {
    const b = teste.sim.bolinhas.find(b => b.id === lider && b.viva);
    const [x, y] = b ? [b.x, b.y] : centro(teste.pista.blocos[0]);
    Object.assign(teste.cam, { x, y, zoom: 0.40 });
  }
  if (roteiro !== "vai-volta") return null;
  const blocos = teste.pista.blocos;
  const [a, b] = [0.2, 0.75].map(f => centro(blocos[Math.floor(f * (blocos.length - 1))]));
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const zoom = Math.min(0.18, innerWidth * 0.59 / Math.abs(dx), innerHeight * 0.59 / Math.abs(dy));
  const x = Math.round(dx * zoom), y = Math.round(dy * zoom);
  const de = [Math.round((innerWidth + x) / 2), Math.round((innerHeight + y) / 2)];
  Object.assign(teste.cam, { x: a[0], y: a[1], zoom });
  return [de, [de[0] - x, de[1] - y]];
}

export function preparar({ pista, definicao, bolinhas, queda, modo: visual, pixels, quedaAcelerada }) {
  if (teste.sim) F.liberar(teste.sim);
  D.liberarDesenho?.(desenho);
  const analise = B.montarPista(definicao ?? B.PISTAS_OFICIAIS[pista], { quantas: 1000 });
  if (!analise.pista || !analise.ok) throw new Error(`${pista}: ${JSON.stringify(analise.erros)}`);
  teste.pista = analise.pista;
  teste.sim = F.criarSimulacao(R, teste.pista, { quantas: bolinhas, semente });
  if (teste.sim.bolinhas.length !== bolinhas) throw new Error("Número de bolinhas diferente do pedido");
  teste.sim.bolinhas.forEach(b => { b.skin = 1 + b.id % 5; });
  F.largar(teste.sim);
  caiu = queda;
  modo = visual;
  prova = pixels;
  // O primeiro corte cai durante o gesto. O intervalo representa um minuto
  // de queda, como na bancada M2, ou a janela intensiva da prova de corte.
  const blocos = Math.max(1, teste.pista.blocos.length - 1);
  const intervalo = quedaAcelerada ? Math.max(3, Math.min(25, Math.floor(600 / blocos)))
    : Math.max(1, Math.round(60 / F.PASSO / blocos));
  agenda = agendar(analise, B, F.PASSO, { primeiraQueda: 105, intervalo });
  for (let i = 0; i < 90; i++) F.passo(teste.sim);
  tela.width = Math.round(innerWidth * dpr);
  tela.height = Math.round(innerHeight * dpr);
  verPistaToda();
  teste.arraste = null;
  desenho = modo === "3d" ? D.criarDesenho(teste.pista, { ...D.VISUAL_PADRAO, tema: teste.pista.tema }) : null;
  leitura = prova ? new OffscreenCanvas(tela.width, tela.height).getContext("2d", { willReadFrequently: true }) : null;
  quadro = 0;
  anterior = null;
  custoDaEntrada = 0;
  eventoAnterior = { ...eventos };
  return enquadramento();
}

export async function montarPiramide() {
  if (!D.iniciarPiramide) return null;
  D.iniciarPiramide(desenho, dpr);
  const limite = relogio() + 60000;
  while (desenho.piramide?.worker && relogio() < limite) await proximoQuadro();
  const p = desenho.piramide;
  if (!p?.niveis) throw new Error(p?.erro || "A pirâmide não ficou pronta");
  return {
    montagemMs: p.montagemMs, workerMs: p.workerMs, bytes: p.bytes,
    niveis: p.niveis.map(({ imagem, escala }) => [imagem.width, imagem.height, escala]),
  };
}

export function png() { return tela.toDataURL("image/png").split(",")[1]; }

export function posar([x, y, zoom]) { Object.assign(teste.cam, { x, y, zoom }); }

async function capturar() {
  leitura.clearRect(0, 0, tela.width, tela.height);
  leitura.drawImage(tela, 0, 0);
  const { data } = leitura.getImageData(0, 0, tela.width, tela.height);
  return new Uint8Array(await crypto.subtle.digest("SHA-256", data)).toHex();
}

export async function renderizar(fase, entrada, seguir = false) {
  // mouse.wheel retorna antes de o Chromium entregar o evento.
  let raf = prova ? 0 : await proximoQuadro();
  if (entrada) {
    const limite = relogio() + 3000;
    while (eventos[entrada] <= eventoAnterior[entrada]) {
      if (relogio() > limite) throw new Error(`O canvas não recebeu ${entrada} em ${fase}`);
      raf = await proximoQuadro();
    }
  }
  eventoAnterior = { ...eventos };
  const entradaMs = custoDaEntrada;
  custoDaEntrada = 0;
  const inicio = relogio(), sim = teste.sim, agora = 1500 + quadro++ * dt;
  F.passo(sim);
  agenda.avancar(sim, F, sim.passos, caiu);
  if (seguir) {
    const [x, y] = agenda.foco();
    Object.assign(teste.cam, { x, y, zoom: 0.55 });
  }
  const iniciouDesenho = relogio();
  if (prova) {
    // As duas versões passam pelos mesmos lados dos limites de 4 e 8 ms.
    // O instante de entrada do desenho continua avançando exatamente 1/60 s.
    const atrasos = [0, 0, 3.99, 4.01, 7.99, 8.01];
    const atraso = prova === "variavel" ? atrasos[quadro % atrasos.length] : 0;
    let comecou = false;
    performance.now = () => {
      if (comecou) return agora + atraso;
      comecou = true;
      return agora;
    };
  }
  try {
    if (desenho) {
      desenho.queda = caiu ? agenda.quadro(sim, sim.passos) : null;
      D.desenharQuadro(desenho, ctx, teste.cam, tela.width, tela.height, dpr, sim, 0.375, agora);
    } else desenharSimples(sim, 0.375, dpr, agora);
  } finally {
    if (prova) delete performance.now;
  }
  const terminou = relogio(), intervalo = anterior === null ? null : raf - anterior;
  anterior = raf;
  const nivel = desenho?.nivelDosLadrilhos ?? null;
  return {
    fase, passo: sim.passos, pose: pose(), nivel, blocosCaidos: agenda.caidos.size,
    piramide: desenho?.piramide?.emUso || false,
    ...(prova === "hash" ? { pixels: await capturar() } : {
      ms: terminou - iniciouDesenho, fisica: iniciouDesenho - inicio, raf: intervalo, entradaMs,
    }),
    ...(fase.startsWith("zoom") || fase === "aquecimento" ? { alvo: alvoDoZoom() } : {}),
  };
}

export async function repetir(n, fase, seguir) {
  const amostras = [];
  for (let i = 0; i < n; i++) amostras.push(await renderizar(fase, null, seguir));
  return amostras;
}
