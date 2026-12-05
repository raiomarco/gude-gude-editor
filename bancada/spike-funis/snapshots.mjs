// Compara o estado serializado do Rapier, inclusive os índices do grafo.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { montarPistaDaBancada, SEMENTE } from "../pista.mjs";

const [base, alvo, pista, pontos = "1,600,900,1200,1466,1532,1800"] = process.argv.slice(2);
const passos = new Set(pontos.split(",").map(Number));
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

async function preparar(repo) {
  const importar = (nome) => import(pathToFileURL(resolve(repo, nome)));
  const { default: Rapier } = await importar("rapier2d-compat-0.14.0.es.js");
  await Rapier.init();
  const blocos = await importar("blocos.js"), fisica = await importar("fisica.js");
  const sim = fisica.criarSimulacao(Rapier, montarPistaDaBancada(blocos, pista), { quantas: 1000, semente: SEMENTE });
  fisica.largar(sim);
  return { fisica, sim };
}

const [a, b] = await Promise.all([preparar(base), preparar(alvo)]);
try {
  for (let i = 1; i <= Math.max(...passos); i++) {
    for (const c of [a, b]) c.fisica.passo(c.sim);
    if (!passos.has(i)) continue;
    const [antes, depois] = [a, b].map(({ sim }) => hash(sim.mundo.takeSnapshot()));
    assert.equal(depois, antes, `${pista}: snapshot no passo ${i}`);
    console.log(`IGUAL ${pista} passo ${i}: ${antes}`);
  }
} finally {
  for (const c of [a, b]) c.fisica.liberar(c.sim);
}
