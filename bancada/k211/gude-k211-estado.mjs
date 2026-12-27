import { pathToFileURL } from "node:url";
import path from "node:path";
import { montarPistaDaBancada, SEMENTE } from "../pista.mjs";

const repo = path.resolve(process.argv[2]);
const pistaId = process.argv[3] || "cima1";
const n = Number(process.argv[4] || 200);
const passos = Number(process.argv[5] || 600);
const semente = Number(process.argv[6] || SEMENTE);

const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default;
await RAPIER.init();
const B = await imp("blocos.js");
const F = await imp("fisica.js");
const pista = montarPistaDaBancada(B, pistaId);
const sim = F.criarSimulacao(RAPIER, pista, { quantas: n, semente });
if (sim.faltaram) throw new Error(`faltaram ${sim.faltaram}`);
F.largar(sim);
for (let i = 0; i < passos; i++) F.passo(sim);

const corpos = sim.bolinhas.map((b) => {
  if (!b.viva) return { id: b.id, viva: false, chegou: Boolean(b.chegou), tempo: b.tempo ?? null };
  const v = b.corpo.linvel();
  return { id: b.id, viva: true, x: b.x, y: b.y, g: b.g, vx: v.x, vy: v.y };
});

console.log(JSON.stringify({
  rapier: RAPIER.version?.() ?? null,
  pista: pistaId,
  bolinhas: n,
  passos: sim.passos,
  semente,
  assinatura: F.assinatura(sim),
  chegaram: sim.chegaram.map((b) => b.id),
  quedas: sim.quedas.map((q) => q.id),
  corpos,
}));
F.liberar(sim);
