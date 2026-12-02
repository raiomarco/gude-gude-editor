// F17 (02/12): confere a pista toda, antes do passo 1. O conferidor de
// corrida só vê as células por onde as bolinhas passam.
// Uso: node bancada/conferir-criacao.mjs <otimizado-antes> <F17> <pista>
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { montarPistaDaBancada, SEMENTE } from "./pista.mjs";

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
  for (const k of ["pista", "celulas", "grade", "gradeDosPisos", "gradeDosTurbos", "pontasDasParedes"]) {
    assert.ok(isDeepStrictEqual(b.sim[k], a.sim[k]), `${id}: ${k} diferente`);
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
