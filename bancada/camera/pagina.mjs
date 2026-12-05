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

let agenda, caiu, modo, prova, quadro, anterior, lider, desenho, leitura, eventoAnterior, semRaf;
let compararGestos;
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
  if (roteiro === "pan" || roteiro === "toda") {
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

export function preparar({ pista, definicao, bolinhas, queda, modo: visual, pixels, quedaAcelerada,
  montaraPiramide, semRafNaPausa, hashGestos }) {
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
  semRaf = semRafNaPausa;
  compararGestos = hashGestos;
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
  const adiarPreparo = !!(montaraPiramide && D.rasterizarRampa);
  desenho = modo === "3d" ? D.criarDesenho(teste.pista, { ...D.VISUAL_PADRAO, tema: teste.pista.tema }, { adiarPreparo }) : null;
  leitura = prova ? new OffscreenCanvas(tela.width, tela.height).getContext("2d", { willReadFrequently: true }) : null;
  quadro = 0;
  anterior = null;
  custoDaEntrada = 0;
  eventoAnterior = { ...eventos };
  return enquadramento();
}

export async function montarPiramide() {
  if (!D.iniciarPiramide) return null;
  while (!desenho.ladrilhos && desenho.prepararEtapa) {
    desenho.prepararEtapa();
    await proximoQuadro();
  }
  D.iniciarPiramide(desenho, dpr, true);
  const limite = relogio() + 60000;
  while (desenho.piramide?.worker && (!desenho.piramide.niveis || desenho.piramide.esperaSombra) && relogio() < limite)
    await proximoQuadro();
  const p = desenho.piramide;
  if (!p?.niveis || p.esperaSombra) throw new Error(p?.erro || "A pirâmide não ficou pronta");
  return {
    montagemMs: p.montagemMs, workerMs: p.workerMs, bytes: p.bytes,
    sombraProntaMs: p.sombraProntaMs,
    bytesSombra: p.sombraProntaMs ? desenho.sombraDaPlataforma.canvas.width * desenho.sombraDaPlataforma.canvas.height * 4 : undefined,
    niveis: p.niveis.map(({ imagem, escala }) => [imagem.width, imagem.height, escala]),
  };
}

export function bytesDoDesenho() {
  const bytes = c => c ? c.width * c.height * 4 : 0;
  const d = desenho, p = d?.piramide;
  return {
    tela: bytes(tela),
    telaDoGesto: bytes(p?.tela),
    piramide: p?.bytes ?? 0,
    preparo: bytes(p?.trabalho?.t.canvas) +
      Object.values(p?.telasDaRampa ?? {}).reduce((b, c) => b + bytes(c), 0),
    ladrilhos: [d?.ladrilhos, d?.ladrilhosFixos, p?.exatos].reduce(
      (soma, mapa) => soma + [...(mapa?.values() ?? [])].reduce((b, t) => b + bytes(t.canvas), 0), 0),
    telasLivres: [...(d?.telasLivres ?? []), ...(d?.telasSaindo ?? [])].reduce((b, c) => b + bytes(c), 0),
    atlas: bytes(d?.atlas?.canvas) + bytes(p?.atlasDoGesto?.atlas?.canvas),
    sombras: bytes(d?.sombrasDoPiso?.canvas) + bytes(d?.sombraDaPlataforma?.canvas) + bytes(d?.sombraDeContato?.canvas),
  };
}

export async function png(variante) {
  let fonte = tela;
  if (variante) {
    fonte = document.createElement("canvas");
    fonte.width = tela.width;
    fonte.height = tela.height;
    globalThis.provaSemPlataforma = variante === "sem-plataforma";
    try {
      D.desenharQuadro(desenho, fonte.getContext("2d"), teste.cam, tela.width, tela.height, dpr,
        teste.sim, 0.375, 1500 + (quadro - 1) * dt);
    } finally {
      globalThis.provaSemPlataforma = false;
    }
  }
  leitura.clearRect(0, 0, tela.width, tela.height);
  leitura.drawImage(fonte, 0, 0);
  const imagem = await leitura.canvas.convertToBlob();
  return new Uint8Array(await imagem.arrayBuffer()).toBase64();
}

export async function hashesDasFontes() {
  const fontes = { piso: desenho.texturaDoChao, sombras: desenho.sombrasDoPiso.canvas,
    cenario: desenho.texturaDoCenario, exterior: desenho.sombraDaPlataforma.canvas };
  const pares = await Promise.all(Object.entries(fontes).map(async ([nome, fonte]) => {
    const g = new OffscreenCanvas(fonte.width, fonte.height).getContext("2d", { willReadFrequently: true });
    g.drawImage(fonte, 0, 0);
    const { data } = g.getImageData(0, 0, fonte.width, fonte.height);
    return [nome, new Uint8Array(await crypto.subtle.digest("SHA-256", data)).toHex()];
  }));
  return Object.fromEntries(pares);
}

export async function hashesDasCopias() {
  globalThis.provaCopias = [];
  await png("fresco");
  const copias = globalThis.provaCopias;
  globalThis.provaCopias = null;
  const g = new OffscreenCanvas(520, 520).getContext("2d", { willReadFrequently: true });
  const hash = async canvas => {
    g.clearRect(0, 0, 520, 520);
    g.drawImage(canvas, 0, 0);
    const { data } = g.getImageData(0, 0, 520, 520);
    return new Uint8Array(await crypto.subtle.digest("SHA-256", data)).toHex();
  };
  const hashes = [];
  for (const { canvas, S, i, j } of copias) {
    const variantes = {};
    if ((S === 0.03125 && ((i === 0 && j === 0) || (i === -1 && j === 1))) || S === 4) {
      for (const v of ["", "rampa", "sombras", "textura"]) variantes[v || "normal"] = await hash(D.provarCopia(desenho, S, i, j, dpr, v));
    }
    hashes.push([Math.log2(S), i, j, await hash(canvas), variantes]);
  }
  return hashes;
}

export async function sondaDosPinceis() {
  const resultados = [];
  for (const [k, i, j] of [[-5, -1, 1], [-5, 0, 0], [2, -1, 17], [2, 2, 17]]) {
    const variantes = {};
    for (const estado of ["novo", "reuso", "limpo", "selo", "reset", "resize", "selo-textura",
      "redonda", "sem-filtro", "alto", "escala:-5", "escala:-2", "escala:0", "escala:1", "escala:2"]) {
      const g = D.sondaDoPincel(desenho, k, i, j, dpr, estado);
      const { data } = g.getImageData(0, 0, 520, 520);
      variantes[estado] = new Uint8Array(await crypto.subtle.digest("SHA-256", data)).toHex();
    }
    resultados.push({ k, i, j, variantes });
  }
  return resultados;
}

export function posar([x, y, zoom]) { Object.assign(teste.cam, { x, y, zoom }); }

export function assinaturaDaFisica() {
  return F.assinatura(teste.sim);
}

export async function capturar() {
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
  if (globalThis.perfilDoDesenho) globalThis.perfilDoDesenho = {};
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
  const gesto = fase !== "aquecimento" && !["zoom-perto", "zoom-aberto", "pinca-parada", "parada-final"].includes(fase);
  const pixelsDoGesto = compararGestos && gesto ? await capturar() : undefined;
  return {
    fase, passo: sim.passos, pose: pose(), nivel, blocosCaidos: agenda.caidos.size,
    ...(globalThis.perfilDoDesenho ? { perfil: globalThis.perfilDoDesenho } : {}),
    piramide: desenho?.piramide?.emUso || false,
    aproximado: desenho?.piramide?.aproximado || false,
    nativa: !desenho?.piramide?.emUso && !desenho?.piramide?.aproximado && !desenho?.piramide?.emMovimento,
    pixelsDoGesto,
    exatos: desenho?.piramide?.totalExatos ?? 0,
    bytesExatos: (desenho?.piramide?.exatos?.size ?? 0) * 4 * 520 ** 2,
    picoExatosMs: desenho?.piramide?.picoExatosMs,
    rampas: desenho?.piramide?.totalRampas,
    bytesRampas: desenho?.piramide?.rampas ? 4 * 520 ** 2 * [...desenho.piramide.rampas.values()].filter(Boolean).length : undefined,
    picoRampaMs: desenho?.piramide?.picoRampaMs,
    ...(prova === "hash" ? { pixels: await capturar() } : {
      ms: terminou - iniciouDesenho, fisica: iniciouDesenho - inicio, raf: intervalo, entradaMs,
    }),
    ...(fase.startsWith("zoom") || fase === "aquecimento" ? { alvo: alvoDoZoom() } : {}),
  };
}

export async function repetir(n, fase, seguir) {
  const amostras = [];
  for (let i = 0; i < n; i++) {
    if (prova && !semRaf && fase.startsWith("parad")) await proximoQuadro();
    amostras.push(await renderizar(fase, null, seguir));
  }
  return amostras;
}
