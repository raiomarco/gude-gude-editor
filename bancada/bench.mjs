// Bancada de física do GUDE GUDE: roda o motor do editor sem tela.
// uso: node bench.mjs <pasta-do-repo> [pistas=cima1,cima2,cima3,cima4] [bolinhas=200,500,1000] [segundos=90]
import { pathToFileURL } from "node:url";
import path from "node:path";
const repo = path.resolve(process.argv[2] || ".");
const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const pistas = (process.argv[3] || "cima1,cima2,cima3,cima4").split(",");
const ns = (process.argv[4] || "200,500,1000").split(",").map(Number);
const segundos = Number(process.argv[5] || 90);
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default; await RAPIER.init();
const blocos = await imp("blocos.js"), F = await imp("fisica.js");
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const out = [];
for (const id of pistas) for (const n of ns) {
  const analise = blocos.montarPista(blocos.PISTAS_OFICIAIS[id], { quantas: 1000 });
  if (!analise.pista) { console.error(id, "sem pista", analise.erros); continue; }
  const sim = F.criarSimulacao(RAPIER, analise.pista, { quantas: n, semente: 123456789 });
  F.largar(sim);
  const tempos = []; const total = Math.round(segundos / F.PASSO);
  const t0 = performance.now();
  for (let k = 0; k < total; k++) { const a = performance.now(); F.passo(sim); tempos.push(performance.now() - a); }
  const ms = performance.now() - t0;
  const r = { pista: id, bolinhas: n, passos: total, ms_total: +ms.toFixed(0), ms_passo_med: +(ms / total).toFixed(3),
    p50: +pct(tempos, 0.5).toFixed(3), p95: +pct(tempos, 0.95).toFixed(3), p99: +pct(tempos, 0.99).toFixed(3), max: +Math.max(...tempos).toFixed(2),
    acima_16ms: tempos.filter((t) => t > 16.67).length, chegaram: sim.chegaram.length, sairam: sim.sairam.length, assinatura: F.assinatura(sim) };
  if (process.env.GUDE_F5 === "1") {
    r.primeira_s = sim.chegaram.length ? Math.min(...sim.chegaram.map((b) => b.tempo)) : null;
    r.quedas = sim.quedas.length;
    r.paradas_5s = sim.bolinhas.filter((b) => b.viva && b.parada * F.PASSO >= 5).length;
    r.posicoes_invalidas = sim.bolinhas.filter((b) => b.viva && !Number.isFinite(b.x + b.y)).length;
  }
  out.push(r); console.log(JSON.stringify(r));
  F.liberar(sim);
}
