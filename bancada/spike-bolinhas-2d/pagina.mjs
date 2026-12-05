import { montarPista, PISTAS_OFICIAIS } from "./blocos.js";
import { assinatura, criarSimulacao, largar, RAIO, passo } from "./fisica.js";
import { criarDesenho, VISUAL_PADRAO } from "./desenho.js";
import { adesivosDeImagem } from "./bolinhas.js";
import { desenharVistaDoTeste, verPistaToda, aoTestar } from "./externo.js";
import RAPIER from "./rapier2d-compat-0.14.0.es.js";

const teste = window.testeDoEditor;
export const tela = document.getElementById("teste-tela");
const dpr = Math.min(2, devicePixelRatio);
const raf = () => new Promise(requestAnimationFrame);
const mediana = valores => valores.sort((a, b) => a - b)[Math.floor(valores.length / 2)];
await RAPIER.init();

function texturaDaSonda() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  g.beginPath(); g.arc(32, 32, 32, 0, 2 * Math.PI); g.clip();
  g.fillStyle = "#ff7b24"; g.fillRect(0, 0, 64, 64);
  g.fillStyle = "#213dbe"; g.fillRect(13, 10, 11, 44);
  g.fillStyle = "#7e1577"; g.fillRect(24, 21, 38, 16);
  adesivosDeImagem[2] = c;
}

export function preparar({ pista, bolinhas, modo, passos, sonda = false }) {
  document.getElementById("teste-externo").hidden = false;
  document.querySelectorAll("#teste-externo > :not(canvas)").forEach(e => { e.style.visibility = "hidden"; });
  tela.setPointerCapture = () => {};
  tela.width = Math.round(innerWidth * dpr);
  tela.height = Math.round(innerHeight * dpr);
  teste.pista = montarPista(PISTAS_OFICIAIS[pista], { quantas: bolinhas }).pista;
  teste.sim = criarSimulacao(RAPIER, teste.pista, { quantas: bolinhas, semente: 123456789 });
  if (teste.sim.bolinhas.length !== bolinhas) throw new Error("Largada sem capacidade");
  teste.sim.bolinhas.forEach((b, i) => { b.skin = 1 + i % 5; });
  largar(teste.sim);
  for (let i = 0; i < passos; i++) passo(teste.sim);
  const estado = assinatura(teste.sim);
  teste.modo = modo;
  teste.desenho = modo === "3d" ? criarDesenho(teste.pista, { ...VISUAL_PADRAO, tema: teste.pista.tema }) : null;
  verPistaToda();
  const vivas = teste.sim.bolinhas.filter(b => b.viva);
  const toda = { ...teste.cam };
  const perto = { x: mediana(vivas.map(b => b.x)), y: mediana(vivas.map(b => b.y)), zoom: 0.9 };
  if (sonda) {
    texturaDaSonda();
    const sim = teste.sim;
    sim.mortes ??= [];
    for (let i = 0; i < 180; i++) {
      const b = sim.bolinhas[i], coluna = i % 18, linha = Math.floor(i / 18);
      b.viva = true; b.voo = b.tubo = b.quique = null;
      b.x = b.ax = perto.x + (coluna < 9 ? -1 : 1) * (innerWidth / 2 / perto.zoom + (coluna % 9 - 4) * 3);
      b.y = b.ay = perto.y + (linha - 5) * 30;
      if (linha >= 3 && linha <= 6) {
        b.x = b.ax = perto.x + (coluna - 8) * 27;
        b.y = b.ay = perto.y + (linha < 5 ? -1 : 1) * (innerHeight / 2 / perto.zoom + (coluna % 9 - 4) * 3);
      }
      b.g = b.ag = i * 0.85367;
      if (linha === 0) b.quique = { passo: sim.passos - 4, altura: 24 };
      if (linha > 6) {
        b.x = b.ax = perto.x + (coluna - 8) * 24;
        b.y = b.ay = perto.y + (linha - 7) * 40;
        b.viva = false;
        if (linha === 7) sim.quedas.push({ id: b.id, x: b.x, y: b.y, vx: 20, vy: 40, passo: sim.passos - 8, frente: coluna % 2 === 0 });
        if (linha === 8) sim.mortes.push({ id: b.id, x: b.x, y: b.y, passo: sim.passos - 6 });
        if (linha === 9) { b.chegada = { passo: sim.passos - 5, vx: 20, vy: 40 }; sim.chegaram.push(b); }
      }
    }
    // Sobreposição de skins diferentes e voos no centro da câmera.
    for (let i = 196; i < 201; i++) {
      const b = sim.bolinhas[i];
      b.viva = true; b.voo = b.tubo = b.quique = null;
      b.x = b.ax = perto.x + (i - 198);
      b.y = b.ay = perto.y;
    }
    if (teste.desenho) Object.assign(teste.desenho, {
      simDosChoques: sim, soltas: new Map(), pulsos: [], sumiramNoAr: new Set(),
      voltando: new Map([[196, sim.passos - 15], [197, sim.passos - 8], [198, sim.passos - 40], [199, sim.passos - 17]]),
    });
    for (let i = 180; i < 196; i++) {
      const b = sim.bolinhas[i];
      b.viva = true; b.tubo = null;
      b.x = b.ax = perto.x + (i - 188) * RAIO * 2;
      b.y = b.ay = perto.y + 180;
      b.voo = { altura: 65, inicio: sim.passos - 13, fim: sim.passos + 17 };
    }
  }
  teste.arraste = null;
  return { estado, vivas: vivas.length, voos: vivas.filter(b => b.voo).length,
    quedas: teste.sim.quedas.length, mortes: teste.sim.mortes?.length || 0, chegadas: teste.sim.chegaram.length,
    toda, perto };
}

function ponteiro(tipo, x, y, pointerType = "mouse", pointerId = 1) {
  tela.dispatchEvent(new PointerEvent(tipo, { pointerType, pointerId, clientX: x, clientY: y }));
}
function roda(deltaY) {
  tela.dispatchEvent(new WheelEvent("wheel", { deltaY, clientX: innerWidth * 0.51, clientY: innerHeight * 0.48, cancelable: true }));
}

export function mover(base) { Object.assign(teste.cam, base); }
export function avancar() { passo(teste.sim); }
export function estadoFisico() { return assinatura(teste.sim); }

export function quadro(caso, i, base, relogio) {
  const x = innerWidth / 2, y = innerHeight / 2;
  if (caso === "gesto") {
    const fase = ((i % 24) + 24) % 24;
    if (!fase) { Object.assign(teste.cam, base); ponteiro("pointerdown", x, y); }
    if (fase === 12) ponteiro("pointerup", x + 86, y + 34);
    if (fase > 0 && fase < 12) ponteiro("pointermove", x + fase * 8, y + fase * 3);
    if (fase >= 12) roda(fase < 18 ? -1 : 1);
  } else if (caso === "pinca") {
    const fase = ((i % 24) + 24) % 24;
    const d = 48 + Math.min(fase, 23 - fase) * 13;
    if (!fase) {
      Object.assign(teste.cam, base);
      ponteiro("pointerdown", x - d, y, "touch", 1);
      ponteiro("pointerdown", x + d, y, "touch", 2);
    } else if (fase === 23) {
      ponteiro("pointercancel", x - d, y, "touch", 1);
      ponteiro("pointercancel", x + d, y, "touch", 2);
    } else {
      ponteiro("pointermove", x - d, y + fase, "touch", 1);
      ponteiro("pointermove", x + d, y + fase, "touch", 2);
    }
  } else if (i === 0) {
    Object.assign(teste.cam, base);
  }
  const agora = performance.now;
  if (relogio !== undefined) performance.now = () => relogio;
  try {
    desenharVistaDoTeste(teste.sim, 0.125 + (((i % 5) + 5) % 5) * 0.17, dpr, 2500 + i * (1000 / 60));
  } finally {
    if (relogio !== undefined) performance.now = agora;
  }
}

let perfil, parte = "";
window.faseBolinhas = fase => { parte = fase; };
window.sondarCtx = ctx => {
  if (!perfil) return ctx;
  // As leituras do relógio e o Proxy só existem na rodada de atribuição de custo.
  const somar = (nome, inicio) => {
    if (!parte) return;
    const fase = perfil[parte] ??= {};
    const op = fase[nome] ??= [0, 0];
    op[0]++;
    op[1] += performance.now() - inicio;
  };
  const metodo = new Map();
  const ops = new Set(["save", "restore", "translate", "rotate", "drawImage", "fill", "beginPath", "arc", "getTransform", "setTransform", "stroke"]);
  return new Proxy(ctx, {
    get(alvo, chave) {
      const valor = Reflect.get(alvo, chave);
      if (typeof valor !== "function") return valor;
      if (!metodo.has(chave)) metodo.set(chave, ops.has(chave) ? (...args) => {
        const inicio = performance.now();
        const resultado = valor.apply(alvo, args);
        somar(chave, inicio);
        return resultado;
      } : valor.bind(alvo));
      return metodo.get(chave);
    },
    set(alvo, chave, valor) {
      const inicio = performance.now();
      const resultado = Reflect.set(alvo, chave, valor);
      if (chave === "globalAlpha" || chave === "fillStyle" || chave === "strokeStyle") somar(chave, inicio);
      return resultado;
    },
  });
};
let custo, inicioDaFase, anterior;
window.medirFase = fase => {
  if (!custo) return;
  const agora = performance.now();
  if (anterior) custo[anterior] = (custo[anterior] || 0) + agora - inicioDaFase;
  anterior = fase;
  inicioDaFase = agora;
};
export async function medir(caso, base, quadros, aquecer, detalhar = false) {
  Object.assign(teste.cam, base);
  const amostras = [];
  let antes = await raf();
  for (let i = -aquecer; i < quadros; i++) {
    custo = {};
    perfil = detalhar && i >= 0 ? {} : null;
    const inicio = performance.now();
    quadro(caso, i, base);
    const inteiro = performance.now() - inicio;
    const seguinte = await raf();
    if (i >= 0) amostras.push({ inteiro, cadencia: seguinte - antes, custo, ...(perfil ? { perfil } : {}) });
    antes = seguinte;
  }
  return amostras;
}

export async function parear(caso, base, quadros, aquecer) {
  const pares = { otimizado: [], spike: [] };
  for (const lado of ["otimizado", "spike", "spike", "otimizado"]) {
    window.usarBase = lado === "otimizado";
    pares[lado].push(...await medir(caso, base, quadros, aquecer));
  }
  return pares;
}

export async function testar(pista, quantidade) {
  document.getElementById("teste-quantas").value = quantidade;
  const erro = aoTestar(PISTAS_OFICIAIS[pista], () => {});
  if (erro) throw new Error(erro);
  const prazo = performance.now() + 10000;
  while (!teste.sim && performance.now() < prazo) await raf();
  document.querySelector('[data-modo="3d"]').click();
  document.getElementById("teste-largar").click();
  const ate = (teste.sim?.passos || 0) + 30;
  while (teste.sim?.passos < ate && performance.now() < prazo) await raf();
  return { pedido: quantidade, quantidade: teste.sim?.bolinhas.length, passos: teste.sim?.passos,
    largou: !!teste.sim?.largou, modo: teste.modo, pausou: !!teste.pausouSozinho };
}
