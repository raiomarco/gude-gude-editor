import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import path from "node:path";
import { montarPistaDaBancada, SEMENTE } from "../pista.mjs";

const repo = path.resolve(process.argv[2]);
const variante = process.argv[3] || "base";
const pistas = (process.argv[4] || "cima1,cima2,cima3,cima4,tudo-caro").split(",");
const n = Number(process.argv[5] || 200);
const sementes = Number(process.argv[6] || 20);
const segundos = Number(process.argv[7] || 180);

const imp = (f) => import(pathToFileURL(path.join(repo, f)).href);
const RAPIER = (await imp("rapier2d-compat-0.14.0.es.js")).default;
await RAPIER.init();
const B = await imp("blocos.js");
const F = await imp("fisica.js");
const limite = Math.round(segundos / F.PASSO);

function carga() {
  return Number(readFileSync("/proc/loadavg", "utf8").split(" ")[0]);
}

for (const pistaId of pistas) {
  const pista = montarPistaDaBancada(B, pistaId);
  for (let i = 0; i < sementes; i++) {
    const semente = (SEMENTE + i) >>> 0;
    const sim = F.criarSimulacao(RAPIER, pista, { quantas: n, semente });
    if (sim.faltaram) throw new Error(`${pistaId}: faltaram ${sim.faltaram}`);
    F.largar(sim);
    for (let k = 0; k < limite; k++) {
      F.passo(sim);
      if (sim.chegaram.length + sim.sairam.length === n) break;
    }
    const ordem = sim.chegaram.map((b) => b.id);
    const presas = sim.bolinhas.filter((b) => b.viva && b.parada * F.PASSO >= 5).map((b) => b.id);
    const vivas = sim.bolinhas.filter((b) => b.viva).length;
    const linha = {
      variante,
      pista: pistaId,
      bolinhas: n,
      semente,
      passos: sim.passos,
      limite,
      terminou: sim.chegaram.length + sim.sairam.length === n,
      vencedora: ordem[0] ?? null,
      ordem,
      chegaram: sim.chegaram.length,
      quedas: sim.quedas.length,
      ids_queda: sim.quedas.map((q) => q.id),
      saidas: sim.sairam.map((b) => b.id),
      vivas,
      presas: presas.length,
      ids_presas: presas,
      primeira_s: sim.chegaram.length ? Math.min(...sim.chegaram.map((b) => b.tempo)) : null,
      assinatura: F.assinatura(sim),
      load1: carga(),
    };
    console.log(JSON.stringify(linha));
    F.liberar(sim);
  }
}
