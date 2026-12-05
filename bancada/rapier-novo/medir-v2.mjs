// Mede o Rapier em um processo isolado, sem alterar os módulos do editor.
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { montarPistaDaBancada } from "../pista.mjs";
const repo = path.resolve(process.argv[2] || ".");
const imp = (f) => import(pathToFileURL(path.resolve(repo, f)).href);
const pistas = (process.argv[3] || "cima1,cima2,cima3,cima4").split(",");
const ns = (process.argv[4] || "200,1000").split(",").map(Number);
const segundos = Number(process.argv[5] || 60);
const variante = process.argv[6] || "original";
const rodada = Number(process.argv[7] || 1);
const modulo = "rapier2d-compat-0.14.0.es.js";
const varianteRapier = variante === "deterministic-otimizado" ? "deterministic" : variante;
if (!["original", "intermediaria", "estavel", "simd", "deterministic"].includes(varianteRapier)) throw Error("Variante do Rapier inválida");
const arquivo = varianteRapier === "original" ? modulo : fileURLToPath(new URL(`./${varianteRapier}/${modulo}`, import.meta.url));
if (["estavel", "simd", "deterministic"].includes(varianteRapier)) {
  const fisica = pathToFileURL(path.resolve(repo, "fisica.js")).href;
  const args = /mundo\.colliders,\s*mundo\.impulseJoints/;
  registerHooks({ load(url, context, next) {
    const carregado = next(url, context);
    if (url !== fisica) return carregado;
    const fonte = String(carregado.source);
    if (!args.test(fonte)) throw Error("Assinatura de physicsPipeline.step inesperada");
    return { ...carregado, source: fonte.replace(args, "mundo.colliders, mundo.softBodies, mundo.impulseJoints") };
  } });
}
const RAPIER = (await imp(arquivo)).default;
await RAPIER.init();
const F = await imp("fisica.js"), blocos = await imp("blocos.js");
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
for (const id of pistas) for (const n of ns) {
  const pista = montarPistaDaBancada(blocos, id);
  const sim = F.criarSimulacao(RAPIER, pista, { quantas: n, semente: 123456789 });
  if (sim.faltaram) throw Error(`Faltaram ${sim.faltaram} bolinhas em ${id}`);
  F.largar(sim);
  const tempos = []; const total = Math.round(segundos / F.PASSO);
  const t0 = performance.now();
  for (let k = 0; k < total; k++) { const a = performance.now(); F.passo(sim); tempos.push(performance.now() - a); }
  const ms = performance.now() - t0;
  const r = { pista: id, bolinhas: n, passos: total, ms_total: +ms.toFixed(0), ms_passo_med: +(ms / total).toFixed(3),
    p50: +pct(tempos, 0.5).toFixed(3), p95: +pct(tempos, 0.95).toFixed(3), p99: +pct(tempos, 0.99).toFixed(3), max: +Math.max(...tempos).toFixed(2),
    acima_16ms: tempos.filter((t) => t > 16.67).length, chegaram: sim.chegaram.length, sairam: sim.sairam.length, assinatura: F.assinatura(sim) };
  r.primeira_s = sim.chegaram.length ? Math.min(...sim.chegaram.map((b) => b.tempo)) : null;
  r.quedas = sim.quedas.length;
  r.paradas_5s = sim.bolinhas.filter((b) => b.viva && b.parada * F.PASSO >= 5).length;
  r.posicoes_invalidas = sim.bolinhas.filter((b) => b.viva && !Number.isFinite(b.x + b.y)).length;
  r.ordem_chegada = sim.chegaram.map((b) => b.id);
  r.ordem_saida = sim.sairam.map((b) => b.id);
  r.eventos_queda = sim.quedas.map(({id, passo}) => ({id, passo}));
  console.log(JSON.stringify({ ...r, variante, rodada }));
  F.liberar(sim);
}
