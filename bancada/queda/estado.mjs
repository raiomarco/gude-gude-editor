import { createHash } from "node:crypto";
import assert from "node:assert/strict";

const hash = (dados) => createHash("sha256").update(JSON.stringify(dados)).digest("hex");
const LADO = 15, GRANDE = 120, PAREDES = 48;
const chave = (i, j) => i * 65536 + j;

function quadrados(formas, lado, folga) {
  const chaves = new Map();
  for (const forma of formas) {
    const xs = forma.map(([x]) => x), ys = forma.map(([, y]) => y);
    const x1 = Math.floor((Math.min(...xs) - folga) / lado), x2 = Math.floor((Math.max(...xs) + folga) / lado);
    const y1 = Math.floor((Math.min(...ys) - folga) / lado), y2 = Math.floor((Math.max(...ys) + folga) / lado);
    for (let i = x1; i <= x2; i++) for (let j = y1; j <= y2; j++) chaves.set(chave(i, j), [i, j]);
  }
  return [...chaves].sort(([a], [b]) => a - b);
}

export function prepararSondas(pista, F) {
  const porBloco = (formas, donos) => {
    const mapa = new Map();
    formas.forEach((forma, i) => {
      const id = donos[i];
      if (!mapa.has(id)) mapa.set(id, []);
      mapa.get(id).push(forma);
    });
    return mapa;
  };
  const pisos = porBloco(pista.pisos, pista.blocoDoPiso);
  const zonas = porBloco(pista.zonas.map(z => z.poligono), pista.zonas.map(z => z.bloco));
  const turbos = porBloco(pista.turbos.map(t => t.poligono), pista.turbos.map(t => t.bloco));
  const freios = porBloco((pista.freios || []).map(f => f.poligono), (pista.freios || []).map(f => f.bloco));
  const paredes = porBloco(pista.paredes.map(([x1, y1, x2, y2]) => [[x1, y1], [x2, y2]]), pista.blocoDaParede);
  return id => {
    const chao = pisos.get(id) ?? [], direcao = zonas.get(id) ?? [];
    return {
      grade: quadrados(direcao, GRANDE, 0),
      gradeDosPisos: quadrados(chao, GRANDE, F.BEIRADA + 2),
      gradeDosTurbos: quadrados(turbos.get(id) ?? [], GRANDE, 0),
      ...(pista.freios?.length ? { gradeDosFreios: quadrados(freios.get(id) ?? [], GRANDE, 0) } : {}),
      gradeDasParedes: quadrados(paredes.get(id) ?? [], PAREDES, F.RAIO + F.ESPESSURA / 2 + F.RAMPA.faixa + 1),
      celulas: quadrados([...chao, ...direcao], LADO, F.BEIRADA + LADO),
    };
  };
}

export function valorDaCelula(c, x, y) {
  if (!c) return null;
  const i = x - c.x1 / LADO, j = y - c.y1 / LADO;
  if (i < 0 || j < 0 || i >= c.nx || j >= c.ny) return 0;
  if (!c.valores) {
    const k = j * c.nx + i;
    return ((c.zona[k] + 1) << 1) | c.piso[k];
  }
  const lado = GRANDE / LADO, ix = i + c.dx, iy = j + c.dy;
  const base = c.blocos.get(Math.floor(iy / lado) * c.colunas + Math.floor(ix / lado));
  return base === undefined ? c.vazio : c.valores[base + (iy % lado) * lado + (ix % lado)];
}

export function estadoDasGrades(sim, sondas) {
  const estado = {};
  for (const [campo, pontos] of Object.entries(sondas)) {
    estado[campo] = hash(pontos.map(([k, [x, y]]) => campo === "celulas"
      ? valorDaCelula(sim.celulas, x, y) : sim[campo]?.get(k) ?? null));
  }
  return estado;
}

export function estadoDoDesenho(sim, queda) {
  return hash({
    queda: [queda.agora, queda.tremendo, [...queda.caidos], [...queda.hora]],
    passos: sim.passos, porteira: Boolean(sim.porteira),
    bolinhas: sim.bolinhas.map(({ id, skin, x, y, g, ax, ay, ag, viva, voo, tubo, quique, saiuDoCano, corpo }) =>
      [id, skin, x, y, g, ax, ay, ag, viva, voo, tubo, quique, saiuDoCano, voo?.livre && corpo?.linvel()]),
    chegaram: sim.chegaram.map(({ id, chegada, tempo }) => [id, chegada, tempo]),
    rotores: sim.rotores.map(({ angulo, anterior, caiu }) => [angulo, anterior, !!caiu]),
    caixas: sim.caixas.map(({ quebrou, caiu }) => [quebrou, !!caiu]),
    bumpers: sim.bumpers.map(({ batida, caiu }) => [batida, !!caiu]),
    barreiras: (sim.barreiras || []).map(({ caiu, batidas }) => [!!caiu, batidas.length]),
    pedacos: sim.pedacos.map(({ corpo, forma, x, y, g, ax, ay, inicio, cai, caiu, sumiu }) =>
      [!!corpo, forma, x, y, g, ax, ay, inicio, cai, caiu, sumiu]),
    choques: (sim.choques ?? []).filter(q => (sim.passos - q.passo) / 60 <= 0.35),
    quedas: sim.quedas, mortes: sim.mortes ?? [],
  });
}

export function provarIsolamento(F, R, pista, primeira, derrubar) {
  const sondas = prepararSondas(pista, F)(primeira);
  const a = F.criarMundo(R, pista), b = F.criarMundo(R, pista);
  try {
    const intacto = estadoDasGrades(a, sondas);
    derrubar(a, new Set([primeira]));
    const caido = estadoDasGrades(a, sondas);
    assert.notEqual(caido.gradeDosPisos, intacto.gradeDosPisos, "O primeiro corte precisa tirar piso");
    assert.deepEqual(estadoDasGrades(b, sondas), intacto, "A queda vazou para uma simulação já aberta");
    const c = F.criarMundo(R, pista);
    try {
      assert.deepEqual(estadoDasGrades(c, sondas), intacto, "A queda contaminou o preparo de uma simulação nova");
    } finally {
      F.liberar(c);
    }
    return { intacto, caido };
  } finally {
    F.liberar(a);
    F.liberar(b);
  }
}
