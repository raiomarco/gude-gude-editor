// Cronometra o passo e o pipeline separadamente. Os contatos são consultados
// depois dos dois cronômetros, só nos passos escolhidos, sem mudar o mundo.
import { PerformanceObserver } from "node:perf_hooks";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { montarPistaDaBancada, SEMENTE } from "../pista.mjs";

const [repo, id, quantidade = "1000", segundos = "30", sondas = ""] = process.argv.slice(2);
const consultar = new Set(sondas.split(",").filter(Boolean).map(Number));
const marcarNoRastreio = new Set((process.env.GUDE_MARCAR_PASSOS ?? "").split(",").filter(Boolean).map(Number));
const importar = (arquivo) => import(pathToFileURL(resolve(repo, arquivo)));
const { default: RAPIER } = await importar("rapier2d-compat-0.14.0.es.js");
await RAPIER.init();
const blocos = await importar("blocos.js"), F = await importar("fisica.js");
const pista = montarPistaDaBancada(blocos, id);
const sim = F.criarSimulacao(RAPIER, pista, { quantas: Number(quantidade), semente: SEMENTE });
F.largar(sim);

const gc = [], obs = new PerformanceObserver((lista) => {
  for (const e of lista.getEntries()) gc.push({ inicio: e.startTime, fim: e.startTime + e.duration, tipo: e.detail.kind });
});
obs.observe({ entryTypes: ["gc"] });

const cpuMs = (uso) => (uso.user + uso.system) / 1000;
const pipeline = sim.mundo.physicsPipeline;
const step = pipeline.step;
let tempoRapier, cpuRapier;
pipeline.step = function (...args) {
  const uso = process.threadCpuUsage(), inicio = performance.now();
  step.apply(this, args);
  tempoRapier = performance.now() - inicio;
  cpuRapier = cpuMs(process.threadCpuUsage(uso));
};

const porHandle = new Map(sim.bolinhas.map((b) => [b.colisor.handle, b]));
const indiceDoPoste = sim.pista.paredes.length;
const pinos = new Set();
for (const f of sim.funis) for (const [x, y, r] of f.pinos || []) {
  const i = sim.pista.postes.findIndex((p) => p[0] === x && p[1] === y && p[2] === r);
  if (i >= 0) pinos.add(sim.pecas[indiceDoPoste + i].colisor.handle);
}

function sondarContatos(tubosAntes) {
  const total = { pares: 0, paresCano: 0, paresEntreTubos: 0, paresPinos: 0, paresCanoInspecionados: 0, contatosCano: 0, contatosPinos: 0 };
  for (const b of sim.bolinhas) {
    if (!b.viva) continue;
    sim.mundo.contactPairsWith(b.colisor, (colisor) => {
      if (!colisor) return;
      const outra = porHandle.get(colisor.handle);
      if (outra && outra.id < b.id) return;
      total.pares++;
      if (tubosAntes.has(b) || tubosAntes.has(outra)) {
        total.paresCano++;
        if (tubosAntes.has(b) && tubosAntes.has(outra)) total.paresEntreTubos++;
        // Consultar o manifold de todos os pares faria a sonda percorrer
        // milhares de listas de adjacência fora do cronômetro.
        if (total.paresCanoInspecionados < 64) {
          total.paresCanoInspecionados++;
          sim.mundo.contactPair(b.colisor, colisor, (m) => { total.contatosCano += m.numContacts(); });
        }
      }
      if (pinos.has(colisor.handle)) {
        total.paresPinos++;
        sim.mundo.contactPair(b.colisor, colisor, (m) => { total.contatosPinos += m.numContacts(); });
      }
    });
  }
  return total;
}

const tempos = [];
const relogio = { monotonicMs: Number(process.hrtime.bigint()) / 1e6, performanceMs: performance.now() };
for (let i = 0; i < Math.round(Number(segundos) / F.PASSO); i++) {
  const tubosAntes = consultar.has(i + 1) ? new Set() : null;
  let noCano = 0, esperando = 0, tentativas = 0;
  for (const b of sim.bolinhas) if (b.viva && b.tubo) {
    tubosAntes?.add(b);
    noCano++;
    if (b.tubo.esperando) esperando++;
    if (b.tubo.funil.bocaFundo && sim.passos + 1 >= b.tubo.fim) tentativas++;
  }
  const marcar = marcarNoRastreio.has(i + 1);
  if (marcar) console.error(`ENTROU ${i + 1}`);
  const uso = process.threadCpuUsage(), inicio = performance.now();
  F.passo(sim);
  const fim = performance.now(), cpu = cpuMs(process.threadCpuUsage(uso));
  if (marcar) console.error(`SAIU ${i + 1}`);
  tempos.push({ passo: sim.passos, inicio, fim, ms: fim - inicio, cpu, tempoRapier, cpuRapier, noCano, esperando, tentativas,
    ...(tubosAntes && { contatos: sondarContatos(tubosAntes) }) });
}
for (let i = 0; i < 2; i++) await new Promise((ok) => setImmediate(ok));
obs.disconnect();
console.log(JSON.stringify({ pista: id, assinatura: F.assinatura(sim), pinosIdentificados: pinos.size, relogio, gc, tempos }));
F.liberar(sim);
