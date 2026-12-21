// F17 (02/12): confere a pista toda, antes do passo 1. O conferidor de
// corrida só vê as células por onde as bolinhas passam.
// Uso: node bancada/conferir-criacao.mjs <otimizado-antes> <F17> <pista>
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { montarPistaDaBancada, SEMENTE } from "./pista.mjs";
import { valorDaCelula } from "./queda/estado.mjs";

const [base, alvo, id] = process.argv.slice(2);
if (!base || !alvo || !id) throw new Error("Informe os dois repos e a pista.");
const imp = (repo, f) => import(pathToFileURL(resolve(repo, f)).href);
const { default: RAPIER } = await imp(base, "rapier2d-compat-0.14.0.es.js");
await RAPIER.init();

async function criar(repo) {
  const [blocos, F] = await Promise.all([imp(repo, "blocos.js"), imp(repo, "fisica.js")]);
  const pista = montarPistaDaBancada(blocos, id), chamadas = [];
  class MundoVigiado extends RAPIER.World {
    createRigidBody(desc) {
      const corpo = super.createRigidBody(desc);
      chamadas.push(["corpo", corpo.handle, structuredClone(desc)]);
      return corpo;
    }
    createCollider(desc, pai) {
      const colisor = super.createCollider(desc, pai);
      chamadas.push(["colisor", colisor.handle, pai?.handle, structuredClone(desc)]);
      return colisor;
    }
  }
  const sim = F.criarSimulacao({ ...RAPIER, World: MundoVigiado }, pista, { quantas: 1000, semente: SEMENTE });
  return { sim, chamadas, liberar: () => F.liberar(sim) };
}

const a = await criar(base), b = await criar(alvo);
try {
  // O tempo de montagem depende da máquina. Os demais campos da pista têm
  // de coincidir, inclusive o nariz da Divisão e o fundo dos portais.
  const { msDosEncontros: tempoA, ...pistaA } = a.sim.pista;
  const { msDosEncontros: tempoB, ...pistaB } = b.sim.pista;
  assert.ok(isDeepStrictEqual(pistaA, pistaB), `${id}: pista diferente`);
  const comoMapa = (g) => (g ? new Map(g) : g);
  for (const k of ["grade", "gradeDosPisos", "gradeDosTurbos"]) {
    assert.ok(isDeepStrictEqual(comoMapa(b.sim[k]), comoMapa(a.sim[k])), `${id}: ${k} diferente`);
  }
  for (const k of ["pontasDasParedes", "narizes"]) {
    assert.ok(isDeepStrictEqual(b.sim[k], a.sim[k]), `${id}: ${k} diferente`);
  }
  const c = a.sim.celulas, d = b.sim.celulas;
  assert.equal(Boolean(c), Boolean(d), `${id}: presença da grade fina`);
  if (c) {
    for (const k of ["x1", "y1", "nx", "ny"]) assert.equal(c[k], d[k], `${id}: grade fina, ${k}`);
    const x0 = c.x1 / 15, y0 = c.y1 / 15;
    for (let j = 0; j < c.ny; j++) for (let i = 0; i < c.nx; i++) {
      if (valorDaCelula(c, x0 + i, y0 + j) !== valorDaCelula(d, x0 + i, y0 + j)) throw new Error(`${id}: grade fina diferente em ${i}, ${j}`);
    }
  }
  assert.ok(isDeepStrictEqual(b.chamadas, a.chamadas), `${id}: ordem, descritores ou handles do Rapier diferentes`);
  assert.ok(isDeepStrictEqual(b.sim.mundo.takeSnapshot(), a.sim.mundo.takeSnapshot()), `${id}: snapshot do Rapier diferente`);
  const grade = a.sim.gradeDasParedes;
  for (const [chave, esperado] of grade) {
    const obtido = b.sim.gradeDasParedes.get(chave);
    assert.ok(obtido?.length === esperado.length && esperado.every((v, i) => v === obtido[i]), `${id}: grade das paredes diferente na chave ${chave}`);
  }
  console.log(`IGUAL ${id} · ${a.chamadas.length} criações de corpo/colisor · ${grade.size} células de paredes`);
} finally {
  a.liberar();
  b.liberar();
}
