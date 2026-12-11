import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { definicaoDaPista } from "./bancada/pista.mjs";

const [base, candidata] = process.argv.slice(2);
const cortes = new Map([[9, 279], [24, 278], [40, 241], [95, 277]]);
const passos = 300;

async function abrir(lado) {
  const importar = nome => import(new URL(`${lado}/${nome}.js`, import.meta.url));
  const [F, B, { default: R }] = await Promise.all([
    importar("fisica"), importar("blocos"), importar("rapier2d-compat-0.14.0.es"),
  ]);
  await R.init();
  const montagem = B.montarPista(definicaoDaPista(B, "cima4"), { quantas: 1000 });
  const sim = F.criarSimulacao(R, montagem.pista, { quantas: 30, semente: 123456789 });
  F.largar(sim);
  return { F, sim };
}

function hashDasCelulas(c) {
  const { valores, zona, piso, ...indices } = c;
  const dados = valores ?? zona;
  const hash = createHash("sha256");
  const lote = new Int32Array(16384);
  for (let i = 0; i < dados.length; i += lote.length) {
    const fatia = dados.subarray(i, i + lote.length);
    lote.set(fatia);
    hash.update(Buffer.from(lote.buffer, 0, fatia.length * 4));
  }
  if (piso) hash.update(piso);
  hash.update(JSON.stringify({ ...indices, blocos: indices.blocos && [...indices.blocos] }));
  return hash.digest("hex");
}

function foto({ F, sim }) {
  return {
    passo: sim.passos,
    fisica: F.assinatura(sim),
    celulas: hashDasCelulas(sim.celulas),
    grade: createHash("sha256").update(JSON.stringify([...sim.grade])).digest("hex"),
    gradeDosPisos: createHash("sha256").update(JSON.stringify([...sim.gradeDosPisos])).digest("hex"),
    fila: sim.celulasPorRefazer?.length ?? 0,
    feitas: sim.celulasFeitas ?? 0,
  };
}

const a = await abrir(base);
const b = await abrir(candidata);
const fases = [];
function conferir(fase) {
  const referencia = foto(a);
  assert.deepEqual(foto(b), referencia, fase);
  fases.push({ fase, ...referencia });
}

try {
  conferir("antes dos cortes");
  for (let i = 0; i < passos; i++) {
    const id = cortes.get(i);
    if (id !== undefined) {
      for (const {F, sim} of [a, b]) F.derrubarBlocos(sim, new Set([id]));
      conferir(`logo após o corte ${id}`);
    }
    a.F.passo(a.sim);
    b.F.passo(b.sim);
    assert.equal(a.F.assinatura(a.sim), b.F.assinatura(b.sim), `passo ${i + 1}`);
    if (id !== undefined) conferir(`primeiro passo após o corte ${id}`);
  }
  conferir("fim");
  assert.equal(a.sim.passos, passos);
  assert(fases.some(({fila}) => fila > 0));
  assert.equal(fases.at(-1).fila, 0);
  const tipo = ({sim}) => (sim.celulas.valores ?? sim.celulas.zona).constructor.name;
  console.log(JSON.stringify({ base, candidata, tipos: [tipo(a), tipo(b)], passos, cortes: [...cortes], fases }));
} finally {
  a.F.liberar(a.sim);
  b.F.liberar(b.sim);
}
