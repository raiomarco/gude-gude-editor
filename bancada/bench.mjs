// Bancada de física do GUDE GUDE: roda o motor do editor sem tela.
// uso: node bench.mjs <pasta-do-repo> [pistas=cima1,cima2,cima3,cima4] [bolinhas=200,500,1000] [segundos=90]
import { pathToFileURL } from "node:url";
import path from "node:path";
import { montarPistaDaBancada, PISTAS_PADRAO, SEMENTE } from "./pista.mjs";
const repo = path.resolve(process.argv[2] || ".");
const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const pistas = (process.argv[3] || PISTAS_PADRAO).split(",");
const ns = (process.argv[4] || "200,500,1000").split(",").map(Number);
const segundos = Number(process.argv[5] || 90);
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const blocos = await imp("blocos.js"), F = await imp("fisica.js");
const total = Math.round(segundos / F.PASSO);
if (!Number.isSafeInteger(total) || total < 1 || ns.some((n) => !Number.isInteger(n) || n < 1 || n > 1000)) {
  throw new Error("Informe uma duração positiva e quantidades inteiras de 1 a 1000 bolinhas.");
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
for (const id of pistas) for (const n of ns) {
  const pista = montarPistaDaBancada(blocos, id);
  const sim = F.criarSimulacao(RAPIER, pista, { quantas: n, semente: SEMENTE });
  if (sim.faltaram) throw new Error(`${id}: faltaram ${sim.faltaram} lugares para as bolinhas`);
  F.largar(sim);
  const tempos = [];
  const t0 = performance.now();
  for (let k = 0; k < total; k++) { const a = performance.now(); F.passo(sim); tempos.push(performance.now() - a); }
  const ms = performance.now() - t0;
  const r = { pista: id, bolinhas: n, passos: total, ms_total: +ms.toFixed(0), ms_passo_med: +(ms / total).toFixed(3),
    p50: +pct(tempos, 0.5).toFixed(3), p95: +pct(tempos, 0.95).toFixed(3), p99: +pct(tempos, 0.99).toFixed(3), max: +tempos.reduce((maior, t) => Math.max(maior, t), 0).toFixed(2),
    acima_16ms: tempos.filter((t) => t > 16.7).length, chegaram: sim.chegaram.length, sairam: sim.sairam.length, assinatura: F.assinatura(sim) };
  console.log(JSON.stringify(r));
  F.liberar(sim);
}
