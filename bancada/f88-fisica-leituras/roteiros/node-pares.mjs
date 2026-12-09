import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { montarPistaDaBancada, SEMENTE } from "./bancada-base/bancada/pista.mjs";

const [pista, segundos, par, ...copias] = process.argv.slice(2);
const modulos = await Promise.all(copias.map(async nome => {
  const raiz = pathToFileURL(resolve(nome) + "/");
  const imp = arquivo => import(new URL(arquivo, raiz));
  const R = (await imp("rapier2d-compat-0.14.0.es.js")).default;
  await R.init();
  const F = await imp("fisica.js");
  const B = await imp("blocos.js");
  const sim = F.criarSimulacao(R, montarPistaDaBancada(B, pista), { quantas: 1000, semente: SEMENTE });
  assert.equal(sim.faltaram, 0);
  F.largar(sim);
  return { nome, F, sim, tempos: [], cpuUs: 0 };
}));
const largura = 12, total = Math.round(Number(segundos) * 60);
for (let inicio = 0; inicio < total; inicio += largura) {
  const vez = Math.floor(inicio / largura) + Number(par);
  for (let j = 0; j < modulos.length; j++) {
    const i = (vez + (vez % 2 ? -j : j) + modulos.length) % modulos.length;
    const { F, sim, tempos } = modulos[i];
    const cpu = process.threadCpuUsage();
    for (let k = inicio; k < Math.min(total, inicio + largura); k++) {
      const t = performance.now();
      F.passo(sim);
      if (k >= 120) tempos.push(performance.now() - t);
    }
    if (inicio >= 120) {
      const { user, system } = process.threadCpuUsage(cpu);
      modulos[i].cpuUs += user + system;
    }
  }
}
const tomadas = modulos.map(({ nome, F, sim, tempos, cpuUs }) => {
  const media = tempos.reduce((a,b) => a+b, 0) / tempos.length;
  tempos.sort((a,b) => a-b);
  const p = f => tempos[Math.ceil(tempos.length * f) - 1];
  const assinatura = F.assinatura(sim);
  F.liberar(sim);
  return { nome, media, cpu: cpuUs / tempos.length / 1000, p50: p(.5), p95: p(.95), assinatura };
});
console.log(JSON.stringify({ pista, par: Number(par), n: 1000, amostras: total - 120, tomadas }));
assert.equal(new Set(tomadas.map(t => t.assinatura)).size, 1);
