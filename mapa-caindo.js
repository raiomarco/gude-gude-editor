// MAPA CAINDO (02/12, proposta a confirmar pelo VOD/Felps): o chão some
// por bloco, do Começo para a frente. Compartilhado entre física e desenho.
import { projetarProgresso, segmentosDoCaminho } from "./progresso.js";

export const GEOMETRIA_DOS_BLOCOS = ["pisos", "zonas", "paredes", "postes", "obstaculos", "turbos", "bumpers", "caixas", "rotores", "canhoes", "funis"];
export const DURACAO_DO_MAPA = 60;   // segundos de simulação entre a vitória e o último corte

export function chavesDoBloco(bloco, tipo) {
  const [inicio, fim] = bloco.pecas[tipo];
  return Array.from({ length: fim - inicio }, (_, i) => inicio + i);
}

// Fila dos encaixes: numa divisão, as duas saídas entram na fila na ordem
// delas. Um bloco desligado entra depois da parte ligada. Uma peça solta vai
// junto com o trecho cujo chão está mais perto do centro dela.
function ordenarBlocos(pista) {
  const porId = new Map(pista.blocos.map((b) => [b.id, b])), saidas = new Map();
  for (const [a, b, saida] of pista.ligacoes) {
    if (!saidas.has(a)) saidas.set(a, []);
    saidas.get(a).push([saida, b]);
  }
  for (const lista of saidas.values()) lista.sort(([a], [b]) => a - b);
  const fixos = pista.blocos.filter((b) => !b.solto), fila = [], vistos = new Set();
  const juntar = (b) => {
    if (!b || b.solto || vistos.has(b.id)) return;
    vistos.add(b.id);
    fila.push([b]);
  };
  for (const raiz of [fixos.find((b) => b.tipo === "comeco"), ...fixos]) {
    const de = fila.length;
    juntar(raiz);
    for (let i = de; i < fila.length; i++) {
      for (const [, id] of saidas.get(fila[i][0].id) || []) juntar(porId.get(id));
    }
  }
  for (const b of pista.blocos) {
    if (!b.solto) continue;
    const x = (b.caixa.x1 + b.caixa.x2) / 2, y = (b.caixa.y1 + b.caixa.y2) / 2;
    let melhor = null, menor = Infinity;
    for (const grupo of fila) {
      const [inicio, fim] = grupo[0].pecas.pisos;
      for (let i = inicio; i < fim; i++) {
        const d = distanciaAoChao(x, y, pista.pisos[i]);
        if (d < menor) { melhor = grupo; menor = d; }
      }
      if (menor === 0) break;
    }
    if (melhor) melhor.push(b); else fila.push([b]);
  }
  return fila;
}

function distanciaAoChao(x, y, p) {
  let dentro = false, menor = Infinity;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], [bx, by] = p[i], dx = bx - ax, dy = by - ay;
    if ((ay > y) !== (by > y) && x < ax + dx * (y - ay) / dy) dentro = !dentro;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    menor = Math.min(menor, (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2);
  }
  return dentro ? 0 : menor;
}

function caixaDoBloco(pista, b) {
  const c = { ...b.caixa };
  const incluir = (x, y, raio = 0) => {
    c.x1 = Math.min(c.x1, x - raio); c.y1 = Math.min(c.y1, y - raio);
    c.x2 = Math.max(c.x2, x + raio); c.y2 = Math.max(c.y2, y + raio);
  };
  for (const i of chavesDoBloco(b, "pisos")) for (const p of pista.pisos[i]) incluir(...p);
  for (const i of chavesDoBloco(b, "paredes")) {
    const [x1, y1, x2, y2] = pista.paredes[i]; incluir(x1, y1); incluir(x2, y2);
  }
  for (const i of chavesDoBloco(b, "postes")) incluir(...pista.postes[i]);
  for (const i of chavesDoBloco(b, "obstaculos")) for (const p of pista.obstaculos[i]) incluir(...p);
  return c;
}

export function prepararMapaCaindo(pista, passosPorSegundo, { versao = "otimizada", duracao = DURACAO_DO_MAPA, imediato = false } = {}) {
  if (!pista.ligacoes || !pista.blocos?.length || !pista.pisos) return null;
  if (!["integral", "ingenua", "otimizada"].includes(versao)) throw new Error("Versão do mapa caindo inválida.");
  const total = Math.round(duracao * passosPorSegundo);
  if (!Number.isSafeInteger(total) || total < 1) throw new Error("Informe uma duração positiva para o mapa cair.");
  const segmentos = segmentosDoCaminho(pista.caminho), comprimento = segmentos.at(-1)?.ate || 0;
  const ordem = ordenarBlocos(pista);
  if (ordem.length > total) throw new Error("A duração é curta demais para apagar um bloco por passo.");
  let anterior = 0;
  const cortes = ordem.map(([bloco], i) => {
    const d = bloco.fimNoCaminho === undefined
      ? projetarProgresso(segmentos, ...(bloco.caminho.at(-1) || bloco.fim.p))
      : segmentos[bloco.fimNoCaminho - 1]?.ate || 0;
    // Ao chegar no fim do bloco, tira aquele pedaço. Reserva um passo por
    // bloco para que nem uma junção ou um final solto dispare dois de uma vez.
    const ideal = comprimento ? Math.ceil(d / comprimento * total) : Math.ceil((i + 1) / ordem.length * total);
    anterior = i === ordem.length - 1 ? total : Math.min(total - (ordem.length - i - 1), Math.max(anterior + 1, ideal));
    return anterior;
  });
  const caixas = new Map(pista.blocos.map((b) => [b, caixaDoBloco(pista, b)]));
  return {
    versao, total, imediato, inicio: null, apagados: 0, semChegada: false, cortes, segmentos, comprimento,
    ordem, caixas, caixasAtivas: new Map(caixas),
    apagado: Object.fromEntries(GEOMETRIA_DOS_BLOCOS.map((k) => [k, new Uint8Array(pista[k].length)])),
  };
}

export function frenteDoMapa(sim, fracao = 0) {
  const m = sim.mapaCaindo;
  if (!m || m.inicio === null || !m.segmentos.length) return null;
  const progresso = Math.max(0, Math.min(1, (sim.passos + fracao - m.inicio) / m.total));
  const distancia = progresso * m.comprimento;
  let a = 0, b = m.segmentos.length - 1;
  while (a < b) {
    const i = (a + b) >>> 1;
    if (m.segmentos[i].ate < distancia) a = i + 1; else b = i;
  }
  const s = m.segmentos[a], f = (distancia - s.de) / s.l;
  return { x: s.x + s.dx * f, y: s.y + s.dy * f, distancia, progresso };
}

export function pistaVisivel(sim) {
  const { pista, mapaCaindo: m } = sim;
  if (!m?.apagados) return pista;
  if (m.vista?.apagados === m.apagados) return m.vista.pista;
  const vista = { ...pista };
  for (const k of GEOMETRIA_DOS_BLOCOS) vista[k] = pista[k].filter((_, i) => !m.apagado[k][i]);
  for (const k of ["ladoDasParedes", "blocoDaParede"]) {
    if (pista[k]) vista[k] = pista[k].filter((_, i) => !m.apagado.paredes[i]);
  }
  vista.blocoDoPiso = pista.blocoDoPiso.filter((_, i) => !m.apagado.pisos[i]);
  if (m.semChegada) vista.chegada = vista.arco = null;
  m.vista = { pista: vista, apagados: m.apagados };
  return vista;
}
